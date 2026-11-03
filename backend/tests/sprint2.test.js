const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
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
        assert.equal(viagensABC1D23.length, 4); // 2 Entradas + 2 Saídas (2 giros completos da mesma placa)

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

        // Rodar novamente deve registrar 10 inalterados e 0 duplicados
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
