const { Router } = require('express');
const healthController = require('../controllers/healthController');
const movimentacaoController = require('../controllers/movimentacaoController');

const router = Router();

// Rotas de Health Check
router.get('/teste', healthController.healthCheck);
router.get('/health', healthController.healthCheck);
router.get('/health/db', healthController.databaseHealthCheck);

// Rotas de Autenticação e Movimentação Rodoviária (iPort / COPI)
router.post('/api/auth/token', movimentacaoController.validarAutenticacao);
router.post('/api/movimentacoes/consulta', movimentacaoController.consultarMovimentacoes);
router.post('/api/movimentacoes/entradas', movimentacaoController.consultarEntradas);
router.post('/api/movimentacoes/saidas', movimentacaoController.consultarSaidas);

// Rotas da Sprint 2 — Sincronização e Persistência no MySQL
router.post('/api/movimentacoes/sincronizar', movimentacaoController.sincronizar);
router.get('/api/movimentacoes', movimentacaoController.listarSalvas);
router.get('/api/movimentacoes/sync-logs', movimentacaoController.listarLogsSync);

module.exports = router;
