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

module.exports = router;
