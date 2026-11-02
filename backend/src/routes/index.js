const { Router } = require('express');
const healthController = require('../controllers/healthController');

const router = Router();

router.get('/teste', healthController.healthCheck);
router.get('/health', healthController.healthCheck);
router.get('/health/db', healthController.databaseHealthCheck);

module.exports = router;
