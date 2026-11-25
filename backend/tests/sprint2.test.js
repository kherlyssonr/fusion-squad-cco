const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const {
    converterDataParaMySQL,
    normalizarTipoMovimentacao,
    mapearParaLinhaBanco,
    salvarLoteMovimentacoes,
} = require('../src/repositories/movimentacaoRepository');
const {
    gerarLoteHomologacaoSimulado,
    sincronizarMovimentacoes,
    obterHistoricoSync,
} = require('../src/services/syncService');
const {
    classificarAmbienteOperacao,
    classificarEtapaFluxo,
    obterPranchaOficialEmap,
    calcularKpisOperacionais,
} = require('../src/services/kpiService');

// Simula uma tabela MySQL em memória para validar idempotência, Status 2 (Alterado) e Status 3 (Cancelado)
const criarBancoMySQLSimulado = () => {
    const tabela = new Map(); // chave: `${ticket}__${tipo_movimentacao}`

    return {
        tabela,
        async execute(sql, valores) {
            const [
                ticket,
                unidade,
                tipo_movimentacao,
                placa_veiculo,
                local_operacao,
                data_movimentacao,
                peso_movimentado,
                status,
                data_status,
            ] = valores;

            const chaveUnica = `${ticket}__${tipo_movimentacao}`;
            const existente = tabela.get(chaveUnica);

            const novoRegistro = {
                ticket,
                unidade,
                tipo_movimentacao,
                placa_veiculo,
                local_operacao,
                data_movimentacao,
                peso_movimentado,
                status,
                data_status,
            };

            if (!existente) {
                tabela.set(chaveUnica, novoRegistro);
                return [{ affectedRows: 1 }]; // Inserido
            }

            const mudou = JSON.stringify(existente) !== JSON.stringify(novoRegistro);
            if (mudou) {
                tabela.set(chaveUnica, novoRegistro);
                return [{ affectedRows: 2 }]; // Atualizado no ON DUPLICATE KEY UPDATE
            }

            return [{ affectedRows: 0 }]; // Idêntico (inalterado)
        },
    };
};

describe('Sprint 2 — Etapa 1: Persistência de Movimentações no MySQL (Card 1)', () => {
    it('Deve converter data da API ("yyyy/MM/dd HH:mm:ss") para DATETIME do MySQL ("yyyy-MM-dd HH:mm:ss")', () => {
        const convertido = converterDataParaMySQL('2026/04/01 08:30:00');
        assert.equal(convertido, '2026-04-01 08:30:00');
    });

    it('Deve normalizar TipoMovimentacao (1/Entrada e 2/Saída)', () => {
        assert.equal(normalizarTipoMovimentacao(1), 'Entrada');
        assert.equal(normalizarTipoMovimentacao('Entrada'), 'Entrada');
        assert.equal(normalizarTipoMovimentacao(2), 'Saída');
        assert.equal(normalizarTipoMovimentacao('Saida'), 'Saída');
    });

    it('Deve mapear campos para o banco descartando dados pessoais do motorista (LGPD)', () => {
        const itemApi = {
            Ticket: 'MOV-2026-00001',
            TipoMovimentacao: 'Entrada',
            PlacaVeiculo: 'abc1d23',
            NomeMotorista: 'João da Silva',
            NumeroDocumentoMotorista: '12345678901',
            Local: 'Box 03',
            DataMovimentacao: '2026/04/01 08:30:00',
            PesoMovimentado: 15000.0,
            DataStatus: '2026/04/01 08:30:00',
            Status: 1,
        };

        const linha = mapearParaLinhaBanco(itemApi, 'VM');

        assert.equal(linha.ticket, 'MOV-2026-00001');
        assert.equal(linha.placa_veiculo, 'ABC1D23');
        assert.equal(linha.data_movimentacao, '2026-04-01 08:30:00');
        assert.equal(linha.peso_movimentado, 15000);
        assert.equal(linha.status, 1);
        assert.equal('NomeMotorista' in linha, false);
        assert.equal('nome_motorista' in linha, false);
        assert.equal('NumeroDocumentoMotorista' in linha, false);
    });

    it('Deve inserir, evitar duplicidade (idempotência) e atualizar Status = 2 (Alterado) e Status = 3 (Cancelado)', async () => {
        const dbMock = criarBancoMySQLSimulado();

        const loteInicial = [
            {
                Ticket: 'MOV-2026-00010',
                TipoMovimentacao: 'Entrada',
                PlacaVeiculo: 'ABC1D23',
                Local: 'Box 01',
                DataMovimentacao: '2026/04/01 08:00:00',
                PesoMovimentado: 14000,
                DataStatus: '2026/04/01 08:00:00',
                Status: 1,
            },
        ];

        const res1 = await salvarLoteMovimentacoes(loteInicial, 'VM', dbMock);
        assert.equal(res1.inseridos, 1);
        assert.equal(res1.atualizados, 0);
        assert.equal(dbMock.tabela.size, 1);

        const res2 = await salvarLoteMovimentacoes(loteInicial, 'VM', dbMock);
        assert.equal(res2.inseridos, 0);
        assert.equal(res2.atualizados, 0);
        assert.equal(res2.inalterados, 1);
        assert.equal(dbMock.tabela.size, 1);

        const loteAlterado = [
            {
                ...loteInicial[0],
                PesoMovimentado: 16500,
                DataStatus: '2026/04/01 08:20:00',
                Status: 2,
            },
        ];
        const res3 = await salvarLoteMovimentacoes(loteAlterado, 'VM', dbMock);
        assert.equal(res3.inseridos, 0);
        assert.equal(res3.atualizados, 1);
        assert.equal(dbMock.tabela.get('MOV-2026-00010__Entrada').status, 2);
        assert.equal(dbMock.tabela.get('MOV-2026-00010__Entrada').peso_movimentado, 16500);

        const loteCancelado = [
            {
                ...loteAlterado[0],
                DataStatus: '2026/04/01 08:40:00',
                Status: 3,
            },
        ];
        const res4 = await salvarLoteMovimentacoes(loteCancelado, 'VM', dbMock);
        assert.equal(res4.atualizados, 1);
        assert.equal(dbMock.tabela.get('MOV-2026-00010__Entrada').status, 3);
        assert.equal(dbMock.tabela.size, 1);
    });
});

describe('Sprint 2 — Etapa 2: Rota e Serviço de Sincronização (Card 2)', () => {
    it('Deve gerar lote de homologação contendo múltiplos giros por placa, veículos no giro, alterados e cancelados', () => {
        const lote = gerarLoteHomologacaoSimulado();
        assert.equal(lote.length, 10);

        const viagensABC1D23 = lote.filter((i) => i.PlacaVeiculo === 'ABC1D23');
        assert.equal(viagensABC1D23.length, 4);

        const alterados = lote.filter((i) => i.Status === 2);
        const cancelados = lote.filter((i) => i.Status === 3);
        assert.ok(alterados.length >= 1);
        assert.ok(cancelados.length >= 1);
    });

    it('Deve sincronizar lote simulado no MySQL e registrar log de execução', async () => {
        const dbMock = criarBancoMySQLSimulado();

        const resultado = await sincronizarMovimentacoes(
            { unidade: 'VM', modoSimulado: true },
            dbMock
        );

        assert.equal(resultado.status, 'ok');
        assert.equal(resultado.sincronizacao.origemDados, 'contingencia_simulada');
        assert.equal(resultado.sincronizacao.totalRecebido, 10);
        assert.equal(resultado.sincronizacao.inseridos, 10);
        assert.equal(dbMock.tabela.size, 10);

        const resultadoRepetido = await sincronizarMovimentacoes(
            { unidade: 'VM', modoSimulado: true },
            dbMock
        );
        assert.equal(resultadoRepetido.sincronizacao.inseridos, 0);
        assert.equal(resultadoRepetido.sincronizacao.inalterados, 10);

        const logs = obterHistoricoSync();
        assert.ok(logs.length >= 2);
        assert.equal(logs[0].status, 'sucesso');
    });
});

describe('Sprint 2 — Etapa 3 e QA: Cálculos dos 6 KPIs do MVP, Viagens por Placa e Alerta de Volume (Cards 3 e 5)', () => {
    it('Deve calcular veículos no giro, viagens por placa, volumes e ignorar cancelados (Status = 3)', () => {
        const lote = gerarLoteHomologacaoSimulado();
        const painel = calcularKpisOperacionais(
            lote,
            { volumeManifestadoTon: 150, metaPranchaTonHora: 30 },
            '2026-04-02 10:45:00'
        );

        // 3 veículos no giro (CCO3A11, CCO4B22, CCO5C33); o cancelado CAN9X99 (Status=3) é ignorado!
        assert.equal(painel.kpis.quantidadeVeiculosNoGiro, 3);
        assert.equal(painel.kpis.viagensConcluidas, 3);

        // Volume realizado = 38.2t + 39.1t + 41.5t = 118.8t
        assert.equal(painel.kpis.volumeRealizadoTon, 118.8);
        assert.equal(painel.kpis.alertaControleVolume, 'NORMAL');

        // Placa ABC1D23 deve contabilizar 2 viagens concluídas e 77.3 toneladas
        const abc = painel.viagensPorVeiculo.find((v) => v.placa === 'ABC1D23');
        assert.ok(abc);
        assert.equal(abc.viagensConcluidas, 2);
        assert.equal(abc.volumeRealizadoTon, 77.3);

        // Veículo CCO5C33 tem 46800 kg (> 45000 kg) -> Crítico (Sobrepeso)
        const cco5 = painel.veiculosNoGiro.find((v) => v.placa === 'CCO5C33');
        assert.equal(cco5.nivelAlerta, 'Crítico (Sobrepeso)');
    });

    it('Deve disparar ALERTA CRÍTICO quando o Volume Realizado atingir ou ultrapassar o Volume Manifestado (Pergunta 15 Q&A)', () => {
        const lote = gerarLoteHomologacaoSimulado();
        // Volume realizado no lote é 118.8t; definindo Volume Manifestado em 110t:
        const painel = calcularKpisOperacionais(
            lote,
            { volumeManifestadoTon: 110, metaPranchaTonHora: 30 },
            '2026-04-02 10:45:00'
        );

        assert.equal(
            painel.kpis.alertaControleVolume,
            'CRÍTICO: VOLUME MANIFESTADO ATINGIDO/ULTRAPASSADO'
        );
        const alertaVol = painel.alertasAtivos.find((a) => a.tipo === 'CONTROLE_VOLUME');
        assert.ok(alertaVol);
        assert.equal(alertaVol.severidade, 'Crítico');
    });

    it('Deve retirar veículo da lista de giro imediatamente quando sua Saída for registrada', () => {
        const lote = gerarLoteHomologacaoSimulado();
        // Registra a saída do veículo CCO3A11 (Ticket MOV-2026-00109)
        lote.push({
            Ticket: 'MOV-2026-00109',
            TipoMovimentacao: 'Saída',
            PlacaVeiculo: 'CCO3A11',
            Local: 'Box 01',
            DataMovimentacao: '2026/04/02 11:00:00',
            PesoMovimentado: 36000.0,
            DataStatus: '2026/04/02 11:00:00',
            Status: 1,
        });

        const painel = calcularKpisOperacionais(lote, {}, '2026-04-02 11:05:00');
        assert.equal(painel.kpis.quantidadeVeiculosNoGiro, 2); // Caiu de 3 para 2!
        assert.equal(painel.kpis.viagensConcluidas, 4); // Subiu de 3 para 4!
    });
});

describe('MVP Final — Regras Oficiais COPI ("Da Operação à Inovação"), Norma EMAP 2026 e Painel Grafana v4', () => {
    it('Deve classificar corretamente o ambiente entre Cais (Berços) e Armazém / AZ (Boxes)', () => {
        assert.equal(classificarAmbienteOperacao('Cais - Berço 101'), 'Cais (Berços)');
        assert.equal(classificarAmbienteOperacao('Cais - Berço 99'), 'Cais (Berços)');
        assert.equal(classificarAmbienteOperacao('AZ - Box 01'), 'Armazém / AZ (Boxes)');
        assert.equal(classificarAmbienteOperacao('AZ - Box 02'), 'Armazém / AZ (Boxes)');
    });

    it('Deve aplicar SLA oficial diferenciado: Cais (60/120 min - Slide 2) vs. Armazém AZ (30/60 min - Slide 5)', () => {
        const loteMisto = [
            {
                Ticket: 'T-CAIS-NORMAL',
                TipoMovimentacao: 'Entrada',
                PlacaVeiculo: 'CAI1A11',
                Local: 'Cais - Berço 101',
                DataMovimentacao: '2026/11/24 10:15:00', // 45 min no Cais -> Normal (< 60m)
                PesoMovimentado: 14800,
                Status: 1,
            },
            {
                Ticket: 'T-AZ-ATENCAO',
                TipoMovimentacao: 'Entrada',
                PlacaVeiculo: 'ARM2B22',
                Local: 'AZ - Box 02',
                Referencia: 'EXP-AZ-UREIA',
                DataMovimentacao: '2026/11/24 10:18:00', // 42 min no Armazém AZ -> Atenção (>= 30m)
                PesoMovimentado: 15200,
                Status: 1,
            },
            {
                Ticket: 'T-AZ-CRITICO',
                TipoMovimentacao: 'Entrada',
                PlacaVeiculo: 'ARM3C33',
                Local: 'AZ - Box 01',
                Referencia: 'EXP-AZ-PORTO',
                DataMovimentacao: '2026/11/24 09:55:00', // 65 min no Armazém AZ -> Crítico (>= 60m)
                PesoMovimentado: 15000,
                Status: 1,
            },
        ];

        const painel = calcularKpisOperacionais(loteMisto, {}, '2026-11-24 11:00:00');
        const cais = painel.veiculosNoGiro.find((v) => v.placa === 'CAI1A11');
        const azAtencao = painel.veiculosNoGiro.find((v) => v.placa === 'ARM2B22');
        const azCritico = painel.veiculosNoGiro.find((v) => v.placa === 'ARM3C33');

        assert.equal(cais.nivelAlerta, 'Normal');
        assert.equal(cais.etapaFluxo, '5. Funil (Carregamento da Carreta ~1h)');
        assert.equal(azAtencao.nivelAlerta, 'Atenção');
        assert.equal(azAtencao.etapaFluxo, '5. Balança / 6. Gate out (Enlonamento >30m)');
        assert.equal(azCritico.nivelAlerta, 'Crítico');
    });

    it('Deve classificar todas as etapas oficiais do caminhão no Cais (Slide 2) e no Armazém AZ (Slide 5)', () => {
        // Cais (Slide 2 COPI)
        assert.equal(
            classificarEtapaFluxo('Cais - Berço 102', 10, 14500),
            '3. Berço (Fila) / 4. Registro TOS-SICOPI'
        );
        assert.equal(
            classificarEtapaFluxo('Cais - Berço 101', 35, 14800),
            '5. Funil (Carregamento da Carreta ~1h)'
        );
        assert.equal(
            classificarEtapaFluxo('Cais - Berço 101', 75, 14800),
            '6. Balança (2ª Pesagem e Ticket ~2h)'
        );
        assert.equal(
            classificarEtapaFluxo('Cais - Berço 99', 145, 46800),
            '6. Balança Cais (Retido Sobrepeso)'
        );

        // Armazém AZ (Slide 5 COPI)
        assert.equal(
            classificarEtapaFluxo('AZ - Box 01', 12, 14600),
            '3. Balança (1ª Pesagem) / 4. Carregamento (~13m)'
        );
        assert.equal(
            classificarEtapaFluxo('AZ - Box 01', 24, 14600),
            '4. Carregamento / 5. Balança (2ª Pesagem)'
        );
        assert.equal(
            classificarEtapaFluxo('AZ - Box 02', 42, 15200),
            '5. Balança / 6. Gate out (Enlonamento >30m)'
        );
    });

    it('Deve retornar as Pranchas Oficiais (t/h) conforme Cap. 9 da Norma EMAP 2026 e Slides 4 a 6 da COPI (incluindo Ureia 200 t/h)', () => {
        assert.equal(obterPranchaOficialEmap('Cais - Berço 101', 'NAVIO-101-CARVAO'), 458.0);
        assert.equal(obterPranchaOficialEmap('Cais - Berço 101', 'NAVIO-101-FERT'), 390.0);
        assert.equal(obterPranchaOficialEmap('Cais - Berço 101', 'NAVIO-101-UREIA'), 320.0);
        assert.equal(obterPranchaOficialEmap('Cais - Berço 99', 'NAVIO-99-FERT'), 310.0);
        assert.equal(obterPranchaOficialEmap('Cais - Berço 102', 'NAVIO-102-GRAOS'), 280.0);
        assert.equal(obterPranchaOficialEmap('AZ - Box 01', 'EXP-AZ-PORTO'), 250.0);
        assert.equal(obterPranchaOficialEmap('AZ - Box 02', 'EXP-AZ-UREIA'), 200.0);
    });

    it('Deve validar a estrutura do dashboard Grafana (dashboard-cco-mvp.json) sem emojis, com 11 painéis, 4 filtros e bolinhas de status', () => {
        const dashPath = path.resolve(__dirname, '../../grafana/dashboard-cco-mvp.json');
        assert.ok(fs.existsSync(dashPath), 'Arquivo grafana/dashboard-cco-mvp.json deve existir');

        const rawJson = fs.readFileSync(dashPath, 'utf8');
        const dashboard = JSON.parse(rawJson);

        assert.equal(dashboard.panels.length, 11);
        assert.equal(dashboard.templating.list.length, 4);

        // Verifica se a operação de Ureia está presente no filtro de Operação/Navio
        const filtroOperacao = dashboard.templating.list.find((v) => v.name === 'operacao');
        assert.ok(filtroOperacao.query.includes('EXP-AZ-UREIA'));

        // Verifica os indicadores circulares (●) na tabela de veículos (Painel 7)
        const painelTabela = dashboard.panels.find((p) => p.id === 7);
        assert.ok(painelTabela.targets[0].rawSql.includes('etapa_fluxo AS "Etapa do Fluxo"'));
        const textoPainel7 = JSON.stringify(painelTabela.fieldConfig.overrides);
        assert.ok(textoPainel7.includes('● Normal'));
        assert.ok(textoPainel7.includes('● Atenção'));
        assert.ok(textoPainel7.includes('● Crítico'));
        assert.ok(textoPainel7.includes('● Crítico (Sobrepeso)'));
    });
});
