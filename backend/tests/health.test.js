const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const healthController = require('../src/controllers/healthController');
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

describe('Testes do Back-end — Sprint 1 (Health, Autenticação iPort e Movimentação Rodoviária)', () => {
    it('GET /health e /teste devem retornar status 200 e mensagem ok', () => {
        const res = createMockRes();
        healthController.healthCheck({}, res);

        assert.equal(res.statusCode, 200);
        assert.equal(res.body.status, 'ok');
        assert.ok(res.body.timestamp);
    });

    it('GET /health/db deve retornar 200 ou 503 com estrutura válida', async () => {
        const res = createMockRes();
        await healthController.databaseHealthCheck({}, res);

        assert.ok([200, 503].includes(res.statusCode));
        assert.ok(['connected', 'disconnected'].includes(res.body.database));
        assert.ok(res.body.timestamp);
    });

    it('Autenticação iPort deve validar unidade inválida', () => {
        assert.throws(
            () => getCredenciaisUnidade('UNIDADE_INEXISTENTE'),
            /Unidade inválida/
        );
    });

    it('Movimentação Rodoviária: deve aceitar parâmetros válidos de Entrada na unidade VM', () => {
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

    it('Movimentação Rodoviária: deve bloquear intervalo maior que 48 horas', () => {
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

    it('Movimentação Rodoviária: deve bloquear Entrada (TipoMovimentacao = 1) fora da unidade VM', () => {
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
    });

    it('Movimentação Rodoviária: deve permitir Saída (TipoMovimentacao = 2) nas unidades COPISI, VM e TIPA', () => {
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

    it('Movimentação Rodoviária: deve sanitizar dados do motorista e extrair Ticket, placa, local, data, peso e status', () => {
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