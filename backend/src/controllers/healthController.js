const { testConnection } = require('../config/database');

const healthCheck = (req, res) => {
    res.status(200).json({
        status: 'ok',
        mensagem: 'Servidor rodando e rota de teste respondendo com sucesso!',
        timestamp: new Date().toISOString(),
    });
};

const databaseHealthCheck = async (req, res) => {
    const dbStatus = await testConnection();

    if (dbStatus.connected) {
        return res.status(200).json({
            status: 'ok',
            database: 'connected',
            timestamp: new Date().toISOString(),
        });
    }

    return res.status(503).json({
        status: 'error',
        database: 'disconnected',
        detalhe: dbStatus.error,
        timestamp: new Date().toISOString(),
    });
};

module.exports = {
    healthCheck,
    databaseHealthCheck,
};
