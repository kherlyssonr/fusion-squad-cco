const env = require('../config/env');
const { obterToken, UNIDADES_VALIDAS } = require('./iportAuthService');

const TIPO_MOVIMENTACAO = {
    ENTRADA: 1,
    SAIDA: 2,
};

const STATUS_MOVIMENTACAO = {
    1: 'Ativo',
    2: 'Alterado',
    3: 'Cancelado',
};

// Regex para o formato exigido pela documentação: "yyyy/MM/dd HH:mm:ss"
const DATA_HORA_REGEX = /^(\d{4})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}):(\d{2})$/;
const LIMITE_JANELA_MS = 48 * 60 * 60 * 1000; // 48 horas em milissegundos

/**
 * Converte uma string "yyyy/MM/dd HH:mm:ss" em objeto Date e valida seu formato.
 * @param {string} dataHoraStr
 * @param {string} nomeCampo
 * @returns {Date}
 */
const parseDataHoraCopi = (dataHoraStr, nomeCampo) => {
    if (!dataHoraStr || typeof dataHoraStr !== 'string') {
        throw new Error(`O campo "${nomeCampo}" é obrigatório e deve estar no formato "yyyy/MM/dd HH:mm:ss".`);
    }

    const match = dataHoraStr.trim().match(DATA_HORA_REGEX);
    if (!match) {
        throw new Error(
            `Formato inválido para "${nomeCampo}" ("${dataHoraStr}"). Use exatamente "yyyy/MM/dd HH:mm:ss" (ex: "2026/04/01 00:00:00").`
        );
    }

    const [, ano, mes, dia, hora, min, seg] = match.map(Number);
    const data = new Date(Date.UTC(ano, mes - 1, dia, hora, min, seg));

    if (
        data.getUTCFullYear() !== ano ||
        data.getUTCMonth() !== mes - 1 ||
        data.getUTCDate() !== dia ||
        data.getUTCHours() !== hora ||
        data.getUTCMinutes() !== min ||
        data.getUTCSeconds() !== seg
    ) {
        throw new Error(`Data/hora inexistente informada em "${nomeCampo}": "${dataHoraStr}".`);
    }

    return data;
};

/**
 * Valida os parâmetros de requisição conforme as Regras de Negócio da documentação v1.0:
 * - DataHoraInicial e DataHoraFinal obrigatórios no formato "yyyy/MM/dd HH:mm:ss"
 * - Intervalo máximo de 48 horas entre data inicial e final
 * - TipoMovimentacao: 1 (Entrada) ou 2 (Saída)
 * - Escopo de unidade: Entrada rodoviária é somente unidade VM (pág. 3 da doc)
 */
const validarParametrosConsulta = ({
    DataHoraInicial,
    DataHoraFinal,
    TipoMovimentacao,
    unidade = 'VM',
}) => {
    const dataInicial = parseDataHoraCopi(DataHoraInicial, 'DataHoraInicial');
    const dataFinal = parseDataHoraCopi(DataHoraFinal, 'DataHoraFinal');

    if (dataFinal < dataInicial) {
        throw new Error('DataHoraFinal deve ser maior ou igual a DataHoraInicial.');
    }

    const diferencaMs = dataFinal.getTime() - dataInicial.getTime();
    if (diferencaMs > LIMITE_JANELA_MS) {
        throw new Error(
            'Janela de consulta excedida: o intervalo máximo permitido entre DataHoraInicial e DataHoraFinal é de 48 horas.'
        );
    }

    const tipo = Number(TipoMovimentacao);
    if (![TIPO_MOVIMENTACAO.ENTRADA, TIPO_MOVIMENTACAO.SAIDA].includes(tipo)) {
        throw new Error('TipoMovimentacao inválido. Utilize 1 para Entrada ou 2 para Saída.');
    }

    const chaveUnidade = String(unidade).toUpperCase();
    if (!UNIDADES_VALIDAS.includes(chaveUnidade)) {
        throw new Error(
            `Unidade inválida: "${unidade}". Unidades válidas: ${UNIDADES_VALIDAS.join(', ')}.`
        );
    }

    if (tipo === TIPO_MOVIMENTACAO.ENTRADA && chaveUnidade !== 'VM') {
        throw new Error(
            `A consulta de Entrada (TipoMovimentacao = 1) no modal rodoviário está disponível somente para a unidade VM (unidade solicitada: ${chaveUnidade}).`
        );
    }

    return {
        payload: {
            DataHoraInicial: DataHoraInicial.trim(),
            DataHoraFinal: DataHoraFinal.trim(),
            TipoMovimentacao: tipo,
        },
        unidade: chaveUnidade,
    };
};

/**
 * Remove/mascara dados sensíveis (CPF/CNH e Nome do Motorista) para compartilhamento seguro na equipe/repositório.
 */
const sanitizarRegistroMovimentacao = (item) => {
    if (!item || typeof item !== 'object') return item;

    return {
        ...item,
        NumeroDocumentoMotorista: item.NumeroDocumentoMotorista ? '***SANITIZADO***' : '',
        NomeMotorista: item.NomeMotorista ? 'MOTORISTA SANITIZADO' : '',
    };
};

/**
 * Extrai os campos-chave exigidos pelo Card de Consumo da API na Sprint 1:
 * Ticket, placa, local, data, peso e status.
 */
const extrairCamposEssenciais = (item) => ({
    ticket: item.Ticket ?? null,
    placa: item.PlacaVeiculo ?? null,
    tipoMovimentacao: item.TipoMovimentacao ?? null,
    local: item.Local ?? null,
    dataMovimentacao: item.DataMovimentacao ?? null,
    pesoMovimentado: item.PesoMovimentado ?? null,
    statusCodigo: item.Status ?? null,
    statusDescricao: STATUS_MOVIMENTACAO[item.Status] || 'Desconhecido',
    dataStatus: item.DataStatus ?? null,
});

/**
 * Executa a consulta POST na API de Integração de Movimentação Rodoviária do iPort.
 */
const consultarMovimentacaoRodoviaria = async ({
    DataHoraInicial,
    DataHoraFinal,
    TipoMovimentacao,
    unidade = 'VM',
    sanitizar = true,
}) => {
    const { payload, unidade: unidadeValidada } = validarParametrosConsulta({
        DataHoraInicial,
        DataHoraFinal,
        TipoMovimentacao,
        unidade,
    });

    const { accessToken } = await obterToken(unidadeValidada);

    const response = await fetch(env.iport.endpoints.movimentacaoRodoviaria, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
        },
        body: JSON.stringify(payload),
    });

    let data;
    const rawText = await response.text();
    try {
        data = JSON.parse(rawText);
    } catch {
        throw new Error(
            `A API de Movimentação Rodoviária retornou um conteúdo que não é JSON válido (HTTP ${response.status}).`
        );
    }

    if (!response.ok) {
        const msg = data.MensagemRetorno || data.message || response.statusText;
        throw new Error(`Erro na API de Movimentação Rodoviária (HTTP ${response.status}): ${msg}`);
    }

    const listaOriginal = Array.isArray(data.Movimentacao) ? data.Movimentacao : [];
    const movimentacoes = sanitizar
        ? listaOriginal.map(sanitizarRegistroMovimentacao)
        : listaOriginal;

    return {
        unidade: unidadeValidada,
        filtro: payload,
        codigoMensagemRetorno: data.CodigoMensagemRetorno,
        mensagemRetorno: data.MensagemRetorno,
        sucesso: data.CodigoMensagemRetorno === 1,
        totalRegistros: movimentacoes.length,
        resumoCamposChave: listaOriginal.map(extrairCamposEssenciais),
        movimentacoes,
    };
};

module.exports = {
    TIPO_MOVIMENTACAO,
    STATUS_MOVIMENTACAO,
    parseDataHoraCopi,
    validarParametrosConsulta,
    sanitizarRegistroMovimentacao,
    extrairCamposEssenciais,
    consultarMovimentacaoRodoviaria,
};

