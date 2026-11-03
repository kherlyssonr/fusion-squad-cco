const { obterToken } = require('../services/iportAuthService');
const {
    TIPO_MOVIMENTACAO,
    consultarMovimentacaoRodoviaria,
} = require('../services/movimentacaoService');

/**
 * POST /api/auth/token
 * Valida a autenticação no ambiente de homologação iPort para uma unidade (VM, COPISI ou TIPA).
 */
const validarAutenticacao = async (req, res) => {
    try {
        const { unidade = 'VM', forceRefresh = false } = req.body || {};
        const resultado = await obterToken(unidade, Boolean(forceRefresh));

        return res.status(200).json({
            status: 'ok',
            mensagem: `Token obtido com sucesso para a unidade ${resultado.unidade}.`,
            unidade: resultado.unidade,
            tokenType: resultado.tokenType,
            expiresIn: resultado.expiresIn,
            fromCache: resultado.fromCache,
            // Exibe apenas um preview seguro do token para não vazar credenciais completas em logs/telas
            tokenPreview: `${resultado.accessToken.slice(0, 10)}...`,
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        return res.status(400).json({
            status: 'error',
            mensagem: error.message,
            timestamp: new Date().toISOString(),
        });
    }
};

/**
 * POST /api/movimentacoes/consulta
 * Consulta movimentações rodoviárias (Entrada = 1 ou Saída = 2).
 */
const consultarMovimentacoes = async (req, res) => {
    try {
        const {
            DataHoraInicial,
            DataHoraFinal,
            TipoMovimentacao,
            unidade = 'VM',
            sanitizar = true,
        } = req.body || {};

        const resultado = await consultarMovimentacaoRodoviaria({
            DataHoraInicial,
            DataHoraFinal,
            TipoMovimentacao,
            unidade,
            sanitizar,
        });

        return res.status(200).json(resultado);
    } catch (error) {
        return res.status(400).json({
            status: 'error',
            mensagem: error.message,
            timestamp: new Date().toISOString(),
        });
    }
};

/**
 * POST /api/movimentacoes/entradas
 * Atalho para consultar Entradas (TipoMovimentacao = 1, exclusivo unidade VM).
 */
const consultarEntradas = async (req, res) => {
    try {
        const { DataHoraInicial, DataHoraFinal, sanitizar = true } = req.body || {};
        const resultado = await consultarMovimentacaoRodoviaria({
            DataHoraInicial,
            DataHoraFinal,
            TipoMovimentacao: TIPO_MOVIMENTACAO.ENTRADA,
            unidade: 'VM',
            sanitizar,
        });

        return res.status(200).json(resultado);
    } catch (error) {
        return res.status(400).json({
            status: 'error',
            mensagem: error.message,
            timestamp: new Date().toISOString(),
        });
    }
};

/**
 * POST /api/movimentacoes/saidas
 * Atalho para consultar Saídas (TipoMovimentacao = 2, unidades VM, COPISI ou TIPA).
 */
const consultarSaidas = async (req, res) => {
    try {
        const {
            DataHoraInicial,
            DataHoraFinal,
            unidade = 'VM',
            sanitizar = true,
        } = req.body || {};

        const resultado = await consultarMovimentacaoRodoviaria({
            DataHoraInicial,
            DataHoraFinal,
            TipoMovimentacao: TIPO_MOVIMENTACAO.SAIDA,
            unidade,
            sanitizar,
        });

        return res.status(200).json(resultado);
    } catch (error) {
        return res.status(400).json({
            status: 'error',
            mensagem: error.message,
            timestamp: new Date().toISOString(),
        });
    }
};

module.exports = {
    validarAutenticacao,
    consultarMovimentacoes,
    consultarEntradas,
    consultarSaidas,
};

