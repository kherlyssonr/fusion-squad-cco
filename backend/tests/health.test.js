const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const healthController = require('../src/controllers/healthController');
const { fetchFromCopi } = require('../src/services/copiService');

// Helper para simular req/res do Express sem precisar abrir porta de rede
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

describe('Testes do Back-end (Etapas 1 e 2)', () => {
    it('GET /health e /teste devem retornar status 200 e mensagem ok', () => {
        const res = createMockRes();
        healthController.healthCheck({}, res);

        assert.equal(res.statusCode, 200);
        assert.equal(res.body.status, 'ok');
        assert.ok(res.body.timestamp);
    });

    it('GET /health/db deve retornar 200 (se MySQL ativo) ou 503 (se MySQL desligado) com estrutura válida', async () => {
        const res = createMockRes();
        await healthController.databaseHealthCheck({}, res);

        assert.ok([200, 503].includes(res.statusCode));
        assert.ok(['connected', 'disconnected'].includes(res.body.database));
        assert.ok(res.body.timestamp);
    });

    it('copiService.fetchFromCopi deve validar quando COPI_API_URL não está configurada', async () => {
        await assert.rejects(
            async () => {
                await fetchFromCopi('/status');
            },
            {
                message: 'COPI_API_URL não está configurada nas variáveis de ambiente.',
            }
        );
    });
});

