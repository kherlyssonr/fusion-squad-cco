const { pool } = require('../config/database');

/**
 * Converte data do formato da API COPI ("yyyy/MM/dd HH:mm:ss")
 * para o formato DATETIME do MySQL ("yyyy-MM-dd HH:mm:ss").
 *
 * @param {string | null | undefined} dataStr
 * @returns {string | null}
 */
const converterDataParaMySQL = (dataStr) => {
    if (!dataStr || typeof dataStr !== 'string') {
        return null;
    }

    const limpo = dataStr.trim();
    if (!limpo) return null;

    // Substitui barras por hífens na parte da data: "2026/04/01 08:30:00" -> "2026-04-01 08:30:00"
    const convertido = limpo.replace(/^(\d{4})\/(\d{2})\/(\d{2})/, '$1-$2-$3');

    if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(convertido)) {
        throw new Error(`Formato de data inválido para conversão MySQL: "${dataStr}"`);
    }

    return convertido;
};

/**
 * Normaliza o valor de TipoMovimentacao para o ENUM do banco ('Entrada' | 'Saída').
 */
const normalizarTipoMovimentacao = (tipo) => {
    if (tipo === 1 || String(tipo).toLowerCase() === 'entrada') {
        return 'Entrada';
    }
    if (
        tipo === 2 ||
        String(tipo).toLowerCase() === 'saída' ||
        String(tipo).toLowerCase() === 'saida'
    ) {
        return 'Saída';
    }
    throw new Error(`TipoMovimentacao inválido ao mapear para o banco: "${tipo}"`);
};

/**
 * Mapeia um registro retornado pela API do iPort para as colunas da tabela movimentacoes_rodoviarias.
 * Garante conformidade com a LGPD ignorando NomeMotorista, TipoDocumentoMotorista e NumeroDocumentoMotorista.
 *
 * @param {object} item - Objeto de movimentação da API
 * @param {string} unidade - 'VM' | 'COPISI' | 'TIPA'
 */
const mapearParaLinhaBanco = (item, unidade = 'VM') => {
    if (!item || typeof item !== 'object') {
        throw new Error('Item de movimentação inválido.');
    }

    const ticket = item.Ticket ? String(item.Ticket).trim() : '';
    const placaVeiculo = item.PlacaVeiculo ? String(item.PlacaVeiculo).trim().toUpperCase() : '';
    const dataMovimentacao = converterDataParaMySQL(item.DataMovimentacao);

    if (!ticket) {
        throw new Error('Campo obrigatório "Ticket" ausente no registro da API.');
    }
    if (!placaVeiculo) {
        throw new Error(`Campo obrigatório "PlacaVeiculo" ausente no Ticket "${ticket}".`);
    }
    if (!dataMovimentacao) {
        throw new Error(`Campo obrigatório "DataMovimentacao" ausente no Ticket "${ticket}".`);
    }

    const tipoMovimentacao = normalizarTipoMovimentacao(item.TipoMovimentacao);
    const dataStatus = converterDataParaMySQL(item.DataStatus) || dataMovimentacao;
    const pesoMovimentado =
        item.PesoMovimentado !== undefined && item.PesoMovimentado !== null && item.PesoMovimentado !== ''
            ? Number(item.PesoMovimentado)
            : 0;
    const status = Number(item.Status) || 1;

    return {
        ticket,
        unidade: String(unidade).toUpperCase(),
        tipo_movimentacao: tipoMovimentacao,
        placa_veiculo: placaVeiculo,
        local_operacao: item.Local || null,
        data_movimentacao: dataMovimentacao,
        peso_movimentado: pesoMovimentado,
        status,
        data_status: dataStatus,
        cnpj_empresa: item.CnpjEmpresa || null,
        nome_empresa: item.NomeEmpresa || null,
        cnpj_transportadora: item.CnpjTransportadora || null,
        nome_transportadora: item.NomeTransportadora || null,
        cnpj_cliente: item.CnpjCliente || null,
        nome_cliente: item.NomeCliente || null,
        referencia: item.Referencia || null,
        tipo_documento_lote: item.TipoDocumentoLote || null,
        numero_documento_lote: item.NumeroDocumentoLote || null,
        tipo_documento_agendamento: item.TipoDocumentoAgendamento || null,
        numero_documento_agendamento: item.NumeroDocumentoAgendamento || null,
        observacao: item.Observacao || null,
    };
};

const UPSERT_SQL = `
INSERT INTO movimentacoes_rodoviarias (
    ticket,
    unidade,
    tipo_movimentacao,
    placa_veiculo,
    local_operacao,
    data_movimentacao,
    peso_movimentado,
    status,
    data_status,
    cnpj_empresa,
    nome_empresa,
    cnpj_transportadora,
    nome_transportadora,
    cnpj_cliente,
    nome_cliente,
    referencia,
    tipo_documento_lote,
    numero_documento_lote,
    tipo_documento_agendamento,
    numero_documento_agendamento,
    observacao
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON DUPLICATE KEY UPDATE
    unidade = VALUES(unidade),
    placa_veiculo = VALUES(placa_veiculo),
    local_operacao = VALUES(local_operacao),
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    data_status = VALUES(data_status),
    cnpj_empresa = VALUES(cnpj_empresa),
    nome_empresa = VALUES(nome_empresa),
    cnpj_transportadora = VALUES(cnpj_transportadora),
    nome_transportadora = VALUES(nome_transportadora),
    cnpj_cliente = VALUES(cnpj_cliente),
    nome_cliente = VALUES(nome_cliente),
    referencia = VALUES(referencia),
    tipo_documento_lote = VALUES(tipo_documento_lote),
    numero_documento_lote = VALUES(numero_documento_lote),
    tipo_documento_agendamento = VALUES(tipo_documento_agendamento),
    numero_documento_agendamento = VALUES(numero_documento_agendamento),
    observacao = VALUES(observacao);
`;

/**
 * Salva um lote de movimentações da API no MySQL usando INSERT ... ON DUPLICATE KEY UPDATE.
 * Trata Ticket duplicado, registros alterados (Status = 2) e cancelados (Status = 3).
 *
 * @param {Array<object>} listaApi - Array Movimentacao[] retornado pela API
 * @param {string} unidade - 'VM' | 'COPISI' | 'TIPA'
 * @param {object} dbExecutor - Pool ou conexão MySQL (permite injeção para testes)
 */
const salvarLoteMovimentacoes = async (listaApi = [], unidade = 'VM', dbExecutor = pool) => {
    if (!Array.isArray(listaApi) || listaApi.length === 0) {
        return {
            unidade: String(unidade).toUpperCase(),
            totalRecebido: 0,
            inseridos: 0,
            atualizados: 0,
            inalterados: 0,
        };
    }

    let inseridos = 0;
    let atualizados = 0;
    let inalterados = 0;

    for (const item of listaApi) {
        const linha = mapearParaLinhaBanco(item, unidade);
        const valores = [
            linha.ticket,
            linha.unidade,
            linha.tipo_movimentacao,
            linha.placa_veiculo,
            linha.local_operacao,
            linha.data_movimentacao,
            linha.peso_movimentado,
            linha.status,
            linha.data_status,
            linha.cnpj_empresa,
            linha.nome_empresa,
            linha.cnpj_transportadora,
            linha.nome_transportadora,
            linha.cnpj_cliente,
            linha.nome_cliente,
            linha.referencia,
            linha.tipo_documento_lote,
            linha.numero_documento_lote,
            linha.tipo_documento_agendamento,
            linha.numero_documento_agendamento,
            linha.observacao,
        ];

        const [result] = await dbExecutor.execute(UPSERT_SQL, valores);

        // No protocolo MySQL para ON DUPLICATE KEY UPDATE:
        // affectedRows === 1 -> novo registro inserido
        // affectedRows === 2 -> registro existente atualizado com novos valores
        // affectedRows === 0 -> registro já existia com valores idênticos
        if (result && result.affectedRows === 1) {
            inseridos++;
        } else if (result && result.affectedRows >= 2) {
            atualizados++;
        } else {
            inalterados++;
        }
    }

    return {
        unidade: String(unidade).toUpperCase(),
        totalRecebido: listaApi.length,
        inseridos,
        atualizados,
        inalterados,
    };
};

/**
 * Lista movimentações já salvas no banco MySQL com filtros opcionais.
 */
const listarMovimentacoesSalvas = async (
    { unidade, tipoMovimentacao, placa, status, limite = 100 } = {},
    dbExecutor = pool
) => {
    const condicoes = [];
    const params = [];

    if (unidade) {
        condicoes.push('unidade = ?');
        params.push(String(unidade).toUpperCase());
    }
    if (tipoMovimentacao) {
        condicoes.push('tipo_movimentacao = ?');
        params.push(normalizarTipoMovimentacao(tipoMovimentacao));
    }
    if (placa) {
        condicoes.push('placa_veiculo = ?');
        params.push(String(placa).trim().toUpperCase());
    }
    if (status !== undefined && status !== null && status !== '') {
        condicoes.push('status = ?');
        params.push(Number(status));
    }

    const whereClause = condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '';
    const limitVal = Math.min(Math.max(Number(limite) || 100, 1), 1000);

    const sql = `
        SELECT
            id,
            ticket,
            unidade,
            tipo_movimentacao,
            placa_veiculo,
            local_operacao,
            data_movimentacao,
            peso_movimentado,
            status,
            data_status,
            nome_transportadora,
            nome_cliente,
            referencia,
            observacao,
            atualizado_em
        FROM movimentacoes_rodoviarias
        ${whereClause}
        ORDER BY data_movimentacao DESC
        LIMIT ${limitVal};
    `;

    const [rows] = await dbExecutor.execute(sql, params);
    return rows;
};

module.exports = {
    converterDataParaMySQL,
    normalizarTipoMovimentacao,
    mapearParaLinhaBanco,
    salvarLoteMovimentacoes,
    listarMovimentacoesSalvas,
};

