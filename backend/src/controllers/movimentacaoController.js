const { obterToken } = require('../services/iportAuthService');
const {
    TIPO_MOVIMENTACAO,
    consultarMovimentacaoRodoviaria,
} = require('../services/movimentacaoService');
const {
    sincronizarMovimentacoes,
    obterHistoricoSync,
} = require('../services/syncService');
const { listarMovimentacoesSalvas } = require('../repositories/movimentacaoRepository');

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
 * Consulta movimentações rodoviárias diretamente na API (Entrada = 1 ou Saída = 2).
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
 * Atalho para consultar Entradas na API (TipoMovimentacao = 1, exclusivo unidade VM).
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
 * Atalho para consultar Saídas na API (TipoMovimentacao = 2, unidades VM, COPISI ou TIPA).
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

/**
 * POST /api/movimentacoes/sincronizar
 * Busca movimentações (da API iPort ou do lote de contingência se modoSimulado=true)
 * e grava/atualiza automaticamente na tabela movimentacoes_rodoviarias do MySQL.
 */
const sincronizar = async (req, res) => {
    try {
        const {
            DataHoraInicial,
            DataHoraFinal,
            TipoMovimentacao = 1,
            unidade = 'VM',
            modoSimulado = false,
        } = req.body || {};

        const resultado = await sincronizarMovimentacoes({
            DataHoraInicial,
            DataHoraFinal,
            TipoMovimentacao,
            unidade,
            modoSimulado: Boolean(modoSimulado),
        });

        return res.status(200).json(resultado);
    } catch (error) {
        return res.status(400).json({
            status: 'error',
            mensagem: error.message,
            logSync: error.logSync || null,
            timestamp: new Date().toISOString(),
        });
    }
};

/**
 * GET /api/movimentacoes
 * Lista os registros já salvos no banco de dados MySQL.
 */
const listarSalvas = async (req, res) => {
    try {
        const { unidade, tipoMovimentacao, placa, status, limite } = req.query || {};
        const registros = await listarMovimentacoesSalvas({
            unidade,
            tipoMovimentacao,
            placa,
            status,
            limite,
        });

        return res.status(200).json({
            status: 'ok',
            total: registros.length,
            movimentacoes: registros,
        });
    } catch (error) {
        return res.status(500).json({
            status: 'error',
            mensagem: `Erro ao consultar movimentações no MySQL: ${error.message}`,
            timestamp: new Date().toISOString(),
        });
    }
};

/**
 * GET /api/movimentacoes/sync-logs
 * Retorna o histórico recente de execuções da rotina de sincronização.
 */
const listarLogsSync = (req, res) => {
    const logs = obterHistoricoSync();
    return res.status(200).json({
        status: 'ok',
        total: logs.length,
        logs,
    });
};

module.exports = {
    validarAutenticacao,
    consultarMovimentacoes,
    consultarEntradas,
    consultarSaidas,
    sincronizar,
    listarSalvas,
    listarLogsSync,
};
