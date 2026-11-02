const healthCheck = (req, res) => {
    res.status(200).json({
        status: 'ok',
        mensagem: 'Servidor rodando e rota de teste respondendo com sucesso!',
        timestamp: new Date().toISOString(),
    });
};

module.exports = {
    healthCheck,
};

