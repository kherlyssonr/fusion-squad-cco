const { obterResumoKpisBanco } = require('../services/kpiService');

/**
 * GET /api/kpis/resumo
 * Retorna todos os 6 KPIs obrigatórios do MVP, alertas ativos, veículos no giro,
 * contagem de viagens por placa e agrupamento por local (Box).
 */
const obterResumo = async (req, res) => {
    try {
        const { volumeManifestadoTon, metaPranchaTonHora } = req.query || {};
        const parametros = {};

        if (volumeManifestadoTon) {
            parametros.volumeManifestadoTon = Number(volumeManifestadoTon);
        }
        if (metaPranchaTonHora) {
            parametros.metaPranchaTonHora = Number(metaPranchaTonHora);
        }

        const resultado = await obterResumoKpisBanco(parametros);
        return res.status(200).json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            ...resultado,
        });
    } catch (error) {
        return res.status(500).json({
            status: 'error',
            mensagem: `Erro ao calcular KPIs no banco de dados: ${error.message}`,
            timestamp: new Date().toISOString(),
        });
    }
};

module.exports = {
    obterResumo,
};

