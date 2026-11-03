const { listarMovimentacoesSalvas } = require('../repositories/movimentacaoRepository');
const { pool } = require('../config/database');

const PARAMETROS_PADRAO = {
    volumeManifestadoTon: 150.0,
    metaPranchaTonHora: 40.0,
    limiteAtencaoMin: 60,
    limiteCriticoMin: 120,
    limiteSobrepesoKg: 45000.0,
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
            const pesoKg = Number(entrada.peso_movimentado ?? entrada.PesoMovimentado ?? 0);
            const dataEntrada = entrada.data_movimentacao ?? entrada.DataMovimentacao;
            const entradaMs = toTimestampMs(dataEntrada) || refMs;
            const tempoMinutos = Math.max(0, Math.round((refMs - entradaMs) / 60000));

            let nivelAlerta = 'Normal';
            if (pesoKg > config.limiteSobrepesoKg) {
                nivelAlerta = 'Crítico (Sobrepeso)';
            } else if (tempoMinutos >= config.limiteCriticoMin) {
                nivelAlerta = 'Crítico';
            } else if (tempoMinutos >= config.limiteAtencaoMin) {
                nivelAlerta = 'Atenção';
            }

            veiculosNoGiro.push({
                ticket,
                placa,
                local,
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
    calcularKpisOperacionais,
    obterResumoKpisBanco,
};

