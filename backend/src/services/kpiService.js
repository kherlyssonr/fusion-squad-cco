const { listarMovimentacoesSalvas } = require('../repositories/movimentacaoRepository');
const { pool } = require('../config/database');

const PARAMETROS_PADRAO = {
    volumeManifestadoTon: 150.0,
    metaPranchaTonHora: 40.0,
    limiteAtencaoMin: 60,
    limiteCriticoMin: 120,
    limiteAtencaoArmazemMin: 30,
    limiteCriticoArmazemMin: 60,
    limiteSobrepesoKg: 45000.0,
};

/**
 * Classifica o ambiente operacional com base no local físico (Cais vs. Armazém AZ).
 */
const classificarAmbienteOperacao = (local = '') => {
    const loc = String(local || '');
    if (/ber[cç]o|cais/i.test(loc)) {
        return 'Cais (Berços)';
    }
    return 'Armazém / AZ (Boxes)';
};

/**
 * Classifica a etapa oficial do ciclo do caminhão conforme os Slides 2 e 5 da COPI.
 */
const classificarEtapaFluxo = (local = '', tempoMinutos = 0, pesoKg = 0, limiteSobrepesoKg = 45000) => {
    const ambiente = classificarAmbienteOperacao(local);
    if (ambiente === 'Cais (Berços)') {
        if (pesoKg > limiteSobrepesoKg) return '6. Balança Cais (Retido Sobrepeso)';
        if (tempoMinutos < 20) return '3. Berço (Fila) / 4. Registro TOS-SICOPI';
        if (tempoMinutos < 60) return '5. Funil (Carregamento da Carreta ~1h)';
        return '6. Balança (2ª Pesagem e Ticket ~2h)';
    }

    if (pesoKg > limiteSobrepesoKg) return '5. Balança AZ (Retido Sobrepeso)';
    if (tempoMinutos <= 13) return '3. Balança (1ª Pesagem) / 4. Carregamento (~13m)';
    if (tempoMinutos < 30) return '4. Carregamento / 5. Balança (2ª Pesagem)';
    return '5. Balança / 6. Gate out (Enlonamento >30m)';
};

/**
 * Retorna a Prancha Oficial (t/h) conforme Cap. 9 da Norma EMAP 2026 e Slides 4, 5 e 6 da COPI.
 */
const obterPranchaOficialEmap = (local = '', referencia = '') => {
    const loc = String(local || '');
    const ref = String(referencia || '').toUpperCase();

    if (loc.includes('101')) {
        if (ref.includes('FERT')) return 390.0;
        if (ref.includes('UREIA')) return 320.0;
        return 458.0;
    }
    if (loc.includes('99')) {
        if (ref.includes('UREIA')) return 250.0;
        return 310.0;
    }
    if (loc.includes('102')) {
        return 280.0;
    }
    if (ref.includes('UREIA')) {
        return 200.0; // Expedição Rodoviária de Ureia reduzida por segurança (Slide 5 e 6 COPI)
    }
    return 250.0; // Expedição Rodoviária Padrão no Armazém Porto (Slide 5 COPI)
};

/**
 * Converte data string ("yyyy-MM-dd HH:mm:ss" ou "yyyy/MM/dd HH:mm:ss") ou Date em timestamp ms.
 */
const toTimestampMs = (valor) => {
    if (!valor) return null;
    if (valor instanceof Date) return valor.getTime();
    const normalizado = String(valor).trim().replace(/\//g, '-').replace(' ', 'T') + 'Z';
    const ms = Date.parse(normalizado);
    return Number.isNaN(ms) ? null : ms;
};

/**
 * Calcula todos os 6 KPIs obrigatórios do MVP (Pergunta 15 do Q&A da COPI) a partir dos registros de movimentação:
 * 1. Quantidade e lista de veículos no giro
 * 2. Produtividade (t/h)
 * 3. Comparação da produtividade real vs. prancha/meta
 * 4. Volume realizado em tempo real (toneladas)
 * 5. Volume manifestado x volume realizado (com alerta automático caso Realizado >= Manifestado)
 * 6. Alertas operacionais (Sobrepeso, Tempo no Giro, Volume e Prancha) + Viagens (giros) por Placa
 *
 * Registros com Status = 3 (Cancelado) são automaticamente ignorados.
 */
const calcularKpisOperacionais = (
    registros = [],
    parametros = {},
    horarioReferencia = null
) => {
    const config = { ...PARAMETROS_PADRAO, ...parametros };

    // Filtra apenas registros ativos (1) ou alterados (2); descarta cancelados (3)
    const registrosValidos = registros.filter((r) => {
        const st = Number(r.status ?? r.Status ?? 1);
        return st === 1 || st === 2;
    });

    const entradasPorTicket = new Map();
    const saidasPorTicket = new Map();
    let menorDataMs = null;
    let maiorDataMs = null;

    for (const r of registrosValidos) {
        const ticket = String(r.ticket ?? r.Ticket ?? '').trim();
        const tipo = String(r.tipo_movimentacao ?? r.TipoMovimentacao ?? '').toLowerCase();
        const dataStr = r.data_movimentacao ?? r.DataMovimentacao;
        const dataMs = toTimestampMs(dataStr);

        if (dataMs !== null) {
            if (menorDataMs === null || dataMs < menorDataMs) menorDataMs = dataMs;
            if (maiorDataMs === null || dataMs > maiorDataMs) maiorDataMs = dataMs;
        }

        if (tipo === 'entrada' || tipo === '1') {
            entradasPorTicket.set(ticket, r);
        } else if (tipo === 'saída' || tipo === 'saida' || tipo === '2') {
            saidasPorTicket.set(ticket, r);
        }
    }

    // Horário de referência para calcular tempo de permanência dos veículos no giro
    const refMs = horarioReferencia
        ? toTimestampMs(horarioReferencia)
        : maiorDataMs || Date.now();

    // 1. Veículos atualmente no giro (têm Entrada válida sem Saída correspondente)
    const veiculosNoGiro = [];
    for (const [ticket, entrada] of entradasPorTicket.entries()) {
        if (!saidasPorTicket.has(ticket)) {
            const placa = String(entrada.placa_veiculo ?? entrada.PlacaVeiculo ?? '').toUpperCase();
            const local = entrada.local_operacao ?? entrada.Local ?? 'Não informado';
            const unidade = entrada.unidade ?? entrada.Unidade ?? 'VM';
            const referencia = entrada.referencia ?? entrada.Referencia ?? '';
            const ambiente = classificarAmbienteOperacao(local);
            const pesoKg = Number(entrada.peso_movimentado ?? entrada.PesoMovimentado ?? 0);
            const dataEntrada = entrada.data_movimentacao ?? entrada.DataMovimentacao;
            const entradaMs = toTimestampMs(dataEntrada) || refMs;
            const tempoMinutos = Math.max(0, Math.round((refMs - entradaMs) / 60000));

            // No Armazém AZ (identificado pelo prefixo "AZ"), aplica o SLA oficial do Slide 5 COPI (30 min / 60 min)
            const usarSlaArmazem =
                /^az\b/i.test(String(local).trim()) &&
                parametros.limiteAtencaoMin === undefined &&
                parametros.limiteCriticoMin === undefined;
            const limAtencao = usarSlaArmazem ? config.limiteAtencaoArmazemMin : config.limiteAtencaoMin;
            const limCritico = usarSlaArmazem ? config.limiteCriticoArmazemMin : config.limiteCriticoMin;

            let nivelAlerta = 'Normal';
            if (pesoKg > config.limiteSobrepesoKg) {
                nivelAlerta = 'Crítico (Sobrepeso)';
            } else if (tempoMinutos >= limCritico) {
                nivelAlerta = 'Crítico';
            } else if (tempoMinutos >= limAtencao) {
                nivelAlerta = 'Atenção';
            }

            const etapaFluxo = classificarEtapaFluxo(local, tempoMinutos, pesoKg, config.limiteSobrepesoKg);

            veiculosNoGiro.push({
                ticket,
                unidade,
                placa,
                local,
                ambiente,
                etapaFluxo,
                referencia,
                dataEntrada,
                tempoMinutos,
                pesoKg,
                nivelAlerta,
                observacao: entrada.observacao ?? entrada.Observacao ?? '',
            });
        }
    }

    // 2. Viagens concluídas, Volume Realizado e Contagem de Giros por Placa (Pergunta 15 Q&A)
    let volumeRealizadoKg = 0;
    const mapaPlacas = new Map();
    const mapaLocais = new Map();

    const garantirLocal = (nomeLocal) => {
        const chave = nomeLocal || 'Não informado';
        if (!mapaLocais.has(chave)) {
            mapaLocais.set(chave, {
                local: chave,
                veiculosNoGiro: 0,
                viagensConcluidas: 0,
                volumeRealizadoTon: 0,
            });
        }
        return mapaLocais.get(chave);
    };

    for (const v of veiculosNoGiro) {
        const loc = garantirLocal(v.local);
        loc.veiculosNoGiro++;

        if (!mapaPlacas.has(v.placa)) {
            mapaPlacas.set(v.placa, {
                placa: v.placa,
                viagensConcluidas: 0,
                emGiroAtualmente: true,
                volumeRealizadoKg: 0,
                volumeRealizadoTon: 0,
            });
        } else {
            mapaPlacas.get(v.placa).emGiroAtualmente = true;
        }
    }

    for (const [ticket, saida] of saidasPorTicket.entries()) {
        const placa = String(saida.placa_veiculo ?? saida.PlacaVeiculo ?? '').toUpperCase();
        const local = saida.local_operacao ?? saida.Local ?? 'Não informado';
        const pesoKg = Number(saida.peso_movimentado ?? saida.PesoMovimentado ?? 0);

        volumeRealizadoKg += pesoKg;

        const loc = garantirLocal(local);
        loc.viagensConcluidas++;
        loc.volumeRealizadoTon = Number((loc.volumeRealizadoTon + pesoKg / 1000).toFixed(2));

        if (!mapaPlacas.has(placa)) {
            mapaPlacas.set(placa, {
                placa,
                viagensConcluidas: 0,
                emGiroAtualmente: false,
                volumeRealizadoKg: 0,
                volumeRealizadoTon: 0,
            });
        }
        const dadosPlaca = mapaPlacas.get(placa);
        dadosPlaca.viagensConcluidas++;
        dadosPlaca.volumeRealizadoKg += pesoKg;
        dadosPlaca.volumeRealizadoTon = Number((dadosPlaca.volumeRealizadoKg / 1000).toFixed(2));
    }

    const volumeRealizadoTon = Number((volumeRealizadoKg / 1000).toFixed(2));

    // 3. Produtividade (t/h) e Comparação com Prancha / Meta
    const horasOperacao =
        menorDataMs !== null && maiorDataMs !== null && maiorDataMs > menorDataMs
            ? Math.max((maiorDataMs - menorDataMs) / 3600000, 1)
            : 1;

    const produtividadeTonHora = Number((volumeRealizadoTon / horasOperacao).toFixed(2));
    const percentualPrancha = Number(
        ((produtividadeTonHora / (config.metaPranchaTonHora || 1)) * 100).toFixed(2)
    );
    const statusPrancha =
        produtividadeTonHora >= config.metaPranchaTonHora
            ? 'DENTRO/ACIMA DA PRANCHA'
            : 'ABAIXO DA PRANCHA';

    // 4. Volume Manifestado x Volume Realizado (Alerta Automático — Pergunta 15 Q&A)
    const percentualVolumeManifestado = Number(
        ((volumeRealizadoTon / (config.volumeManifestadoTon || 1)) * 100).toFixed(2)
    );

    let alertaControleVolume = 'NORMAL';
    if (volumeRealizadoTon >= config.volumeManifestadoTon) {
        alertaControleVolume = 'CRÍTICO: VOLUME MANIFESTADO ATINGIDO/ULTRAPASSADO';
    } else if (volumeRealizadoTon >= config.volumeManifestadoTon * 0.9) {
        alertaControleVolume = 'ATENÇÃO: VOLUME PRÓXIMO DO MANIFESTADO (>= 90%)';
    }

    // 5. Consolidação de Alertas Operacionais Ativos
    const alertasAtivos = [];
    if (alertaControleVolume !== 'NORMAL') {
        alertasAtivos.push({
            tipo: 'CONTROLE_VOLUME',
            severidade: volumeRealizadoTon >= config.volumeManifestadoTon ? 'Crítico' : 'Atenção',
            mensagem: `${alertaControleVolume} (${volumeRealizadoTon}t / ${config.volumeManifestadoTon}t)`,
        });
    }
    if (statusPrancha === 'ABAIXO DA PRANCHA' && saidasPorTicket.size > 0) {
        alertasAtivos.push({
            tipo: 'PRODUTIVIDADE_PRANCHA',
            severidade: 'Atenção',
            mensagem: `Produtividade atual (${produtividadeTonHora} t/h) abaixo da prancha (${config.metaPranchaTonHora} t/h).`,
        });
    }
    for (const v of veiculosNoGiro) {
        if (v.nivelAlerta !== 'Normal') {
            alertasAtivos.push({
                tipo: v.nivelAlerta.includes('Sobrepeso') ? 'SOBREPESO' : 'TEMPO_GIRO',
                severidade: v.nivelAlerta,
                placa: v.placa,
                ticket: v.ticket,
                local: v.local,
                mensagem: `Veículo ${v.placa} (${v.local}) em nível ${v.nivelAlerta} (${v.tempoMinutos} min no giro, ${v.pesoKg} kg).`,
            });
        }
    }

    const viagensPorVeiculo = Array.from(mapaPlacas.values()).sort(
        (a, b) => b.viagensConcluidas - a.viagensConcluidas || b.volumeRealizadoTon - a.volumeRealizadoTon
    );

    const movimentacaoPorLocal = Array.from(mapaLocais.values()).sort((a, b) =>
        a.local.localeCompare(b.local)
    );

    return {
        kpis: {
            quantidadeVeiculosNoGiro: veiculosNoGiro.length,
            viagensConcluidas: saidasPorTicket.size,
            produtividadeTonHora,
            metaPranchaTonHora: config.metaPranchaTonHora,
            percentualPrancha,
            statusPrancha,
            volumeRealizadoTon,
            volumeManifestadoTon: config.volumeManifestadoTon,
            percentualVolumeManifestado,
            alertaControleVolume,
            totalAlertasAtivos: alertasAtivos.length,
        },
        alertasAtivos,
        veiculosNoGiro,
        viagensPorVeiculo,
        movimentacaoPorLocal,
    };
};

/**
 * Busca os registros salvos no MySQL e retorna o painel consolidado de KPIs.
 */
const obterResumoKpisBanco = async (parametrosCustomizados = {}, dbExecutor = pool) => {
    const registros = await listarMovimentacoesSalvas({ limite: 1000 }, dbExecutor);
    return calcularKpisOperacionais(registros, parametrosCustomizados);
};

module.exports = {
    PARAMETROS_PADRAO,
    classificarAmbienteOperacao,
    classificarEtapaFluxo,
    obterPranchaOficialEmap,
    calcularKpisOperacionais,
    obterResumoKpisBanco,
};

