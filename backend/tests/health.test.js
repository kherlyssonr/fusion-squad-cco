const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const healthController = require('../src/controllers/healthController');
const { pool } = require('../src/config/database');
const { getCredenciaisUnidade } = require('../src/services/iportAuthService');
const {
    validarParametrosConsulta,
    sanitizarRegistroMovimentacao,
    extrairCamposEssenciais,
} = require('../src/services/movimentacaoService');

const createMockRes = () => {
    const res = {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(data) {
            this.body = data;
            return this;
        },
    };
    return res;
};

describe('Testes do Back-end e Cenários de QA — Sprint 1', () => {
    after(async () => {
        await pool.end().catch(() => {});
    });

    it('Health Check: GET /health e /teste devem retornar status 200 e mensagem ok', () => {
        const res = createMockRes();
        healthController.healthCheck({}, res);

        assert.equal(res.statusCode, 200);
        assert.equal(res.body.status, 'ok');
        assert.ok(res.body.timestamp);
    });

    it('Health Check DB: GET /health/db deve retornar 200 ou 503 com estrutura válida', async () => {
        const res = createMockRes();
        await healthController.databaseHealthCheck({}, res);

        assert.ok([200, 503].includes(res.statusCode));
        assert.ok(['connected', 'disconnected'].includes(res.body.database));
        assert.ok(res.body.timestamp);
    });

    it('[QA CT-02] Autenticação Inválida: deve rejeitar unidade inexistente', () => {
        assert.throws(
            () => getCredenciaisUnidade('UNIDADE_INEXISTENTE'),
            /Unidade inválida/
        );
    });

    it('[QA CT-07] Campos Válidos: deve aceitar parâmetros válidos de Entrada na unidade VM', () => {
        const resultado = validarParametrosConsulta({
            DataHoraInicial: '2026/04/01 00:00:00',
            DataHoraFinal: '2026/04/02 23:59:59',
            TipoMovimentacao: 1,
            unidade: 'VM',
        });

        assert.equal(resultado.unidade, 'VM');
        assert.deepEqual(resultado.payload, {
            DataHoraInicial: '2026/04/01 00:00:00',
            DataHoraFinal: '2026/04/02 23:59:59',
            TipoMovimentacao: 1,
        });
    });

    it('[QA CT-07] Regra 48h: deve bloquear intervalo maior que 48 horas', () => {
        assert.throws(
            () =>
                validarParametrosConsulta({
                    DataHoraInicial: '2026/04/01 00:00:00',
                    DataHoraFinal: '2026/04/03 00:00:01',
                    TipoMovimentacao: 1,
                    unidade: 'VM',
                }),
            /intervalo máximo permitido entre DataHoraInicial e DataHoraFinal é de 48 horas/
        );
    });

    it('[QA CT-07] Campos Ausentes/Inválidos: deve bloquear datas mal formatadas, invertidas ou TipoMovimentacao inválido', () => {
        // Data ausente
        assert.throws(
            () =>
                validarParametrosConsulta({
                    DataHoraInicial: '',
                    DataHoraFinal: '2026/04/01 10:00:00',
                    TipoMovimentacao: 1,
                }),
            /obrigatório/
        );

        // Formato ISO em vez de yyyy/MM/dd HH:mm:ss
        assert.throws(
            () =>
                validarParametrosConsulta({
                    DataHoraInicial: '2026-04-01 00:00:00',
                    DataHoraFinal: '2026/04/01 10:00:00',
                    TipoMovimentacao: 1,
                }),
            /Formato inválido/
        );

        // Data final menor que data inicial
        assert.throws(
            () =>
                validarParametrosConsulta({
                    DataHoraInicial: '2026/04/02 10:00:00',
                    DataHoraFinal: '2026/04/01 10:00:00',
                    TipoMovimentacao: 1,
                }),
            /DataHoraFinal deve ser maior ou igual a DataHoraInicial/
        );

        // TipoMovimentacao inválido (ex: 3)
        assert.throws(
            () =>
                validarParametrosConsulta({
                    DataHoraInicial: '2026/04/01 00:00:00',
                    DataHoraFinal: '2026/04/01 10:00:00',
                    TipoMovimentacao: 3,
                }),
            /TipoMovimentacao inválido/
        );
    });

    it('[QA CT-07] Escopo por Unidade: deve bloquear Entrada (Tipo 1) fora da unidade VM e permitir Saída (Tipo 2) em todas', () => {
        assert.throws(
            () =>
                validarParametrosConsulta({
                    DataHoraInicial: '2026/04/01 00:00:00',
                    DataHoraFinal: '2026/04/01 12:00:00',
                    TipoMovimentacao: 1,
                    unidade: 'COPISI',
                }),
            /somente para a unidade VM/
        );

        for (const unidade of ['COPISI', 'VM', 'TIPA']) {
            const res = validarParametrosConsulta({
                DataHoraInicial: '2026/04/01 00:00:00',
                DataHoraFinal: '2026/04/01 12:00:00',
                TipoMovimentacao: 2,
                unidade,
            });
            assert.equal(res.unidade, unidade);
            assert.equal(res.payload.TipoMovimentacao, 2);
        }
    });

    it('[QA CT-03] Resposta Vazia: deve processar lista vazia sem erros', () => {
        const listaVazia = [];
        const resumo = listaVazia.map(extrairCamposEssenciais);
        assert.equal(resumo.length, 0);
    });

    it('[QA CT-05 e CT-06] Registro Alterado (Status = 2) e Cancelado (Status = 3): deve traduzir status corretamente', () => {
        const regAlterado = extrairCamposEssenciais({
            Ticket: 'MOV-2026-00002',
            PlacaVeiculo: 'XYZ9K88',
            TipoMovimentacao: 'Entrada',
            Local: 'Box 01',
            DataMovimentacao: '2026/04/01 09:00:00',
            PesoMovimentado: 18500.0,
            DataStatus: '2026/04/01 09:15:00',
            Status: 2,
        });
        assert.equal(regAlterado.statusCodigo, 2);
        assert.equal(regAlterado.statusDescricao, 'Alterado');

        const regCancelado = extrairCamposEssenciais({
            Ticket: 'MOV-2026-00003',
            PlacaVeiculo: 'DEF4G56',
            TipoMovimentacao: 'Saída',
            Local: 'Box 02',
            DataMovimentacao: '2026/04/01 10:00:00',
            PesoMovimentado: 0,
            DataStatus: '2026/04/01 10:05:00',
            Status: 3,
        });
        assert.equal(regCancelado.statusCodigo, 3);
        assert.equal(regCancelado.statusDescricao, 'Cancelado');
    });

    it('[QA CT-08] Sanitização LGPD: deve mascarar dados do motorista e extrair Ticket, placa, local, data, peso e status', () => {
        const exemploApi = {
            Ticket: 'MOV-2026-00001',
            TipoMovimentacao: 'Entrada',
            PlacaVeiculo: 'ABC1D23',
            NumeroDocumentoMotorista: '12345678901',
            NomeMotorista: 'João da Silva',
            Local: 'Box 03',
            DataMovimentacao: '2026/04/01 08:30:00',
            PesoMovimentado: 15000.0,
            DataStatus: '2026/04/01 08:30:00',
            Status: 1,
        };

        const sanitizado = sanitizarRegistroMovimentacao(exemploApi);
        assert.equal(sanitizado.NumeroDocumentoMotorista, '***SANITIZADO***');
        assert.equal(sanitizado.NomeMotorista, 'MOTORISTA SANITIZADO');

        const camposChave = extrairCamposEssenciais(exemploApi);
        assert.deepEqual(camposChave, {
            ticket: 'MOV-2026-00001',
            placa: 'ABC1D23',
            tipoMovimentacao: 'Entrada',
            local: 'Box 03',
            dataMovimentacao: '2026/04/01 08:30:00',
            pesoMovimentado: 15000.0,
            statusCodigo: 1,
            statusDescricao: 'Ativo',
            dataStatus: '2026/04/01 08:30:00',
        });
    });
});
