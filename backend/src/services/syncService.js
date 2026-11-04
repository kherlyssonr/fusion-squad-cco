const { consultarMovimentacaoRodoviaria } = require('./movimentacaoService');
const { salvarLoteMovimentacoes } = require('../repositories/movimentacaoRepository');
const { pool } = require('../config/database');

// Histórico em memória das últimas sincronizações (útil para auditoria e diagnóstico)
const historicoSincronizacao = [];
const MAX_LOGS = 50;

const registrarLogSync = (entradaLog) => {
    const registro = {
        id: historicoSincronizacao.length + 1,
        timestamp: new Date().toISOString(),
        ...entradaLog,
    };
    historicoSincronizacao.unshift(registro);
    if (historicoSincronizacao.length > MAX_LOGS) {
        historicoSincronizacao.pop();
    }
    return registro;
};

/**
 * Gera um lote realista de movimentações rodoviárias (Entrada e Saída) para alimentar
 * o banco MySQL e os painéis do Grafana enquanto o client_id da homologação estiver pendente.
 *
 * Contempla todos os cenários confirmados pela COPI:
 * - Caminhões que já concluíram 1ª e 2ª viagem (múltiplos giros pela mesma PlacaVeiculo)
 * - Caminhões atualmente NO GIRO (possuem Entrada ativa sem Saída) em diferentes Boxes e tempos (Normal, Atenção, Crítico)
 * - Registro Alterado (Status = 2)
 * - Registro Cancelado (Status = 3)
 */
const gerarLoteHomologacaoSimulado = () => [
    // 1. Placa ABC1D23 — 1ª Viagem concluída (Entrada + Saída) no Box 01
    {
        Ticket: 'MOV-2026-00101',
        CnpjEmpresa: '00000000000100',
        NomeEmpresa: 'COPI Operações Portuárias S.A.',
        TipoMovimentacao: 'Entrada',
        PlacaVeiculo: 'ABC1D23',
        CnpjTransportadora: '11111111000111',
        NomeTransportadora: 'TransPorto Logística Ltda.',
        CnpjCliente: '22222222000122',
        NomeCliente: 'AgroGrãos Exportadora S.A.',
        Referencia: 'NAVIO-2026-01',
        TipoDocumentoLote: 'BL',
        NumeroDocumentoLote: 'BL-900100',
        Local: 'Box 01',
        DataMovimentacao: '2026/04/02 07:00:00',
        PesoMovimentado: 14500.0,
        Observacao: '1ª viagem do veículo ABC1D23 - Entrada',
        DataStatus: '2026/04/02 07:00:00',
        Status: 1,
    },
    {
        Ticket: 'MOV-2026-00101',
        CnpjEmpresa: '00000000000100',
        NomeEmpresa: 'COPI Operações Portuárias S.A.',
        TipoMovimentacao: 'Saída',
        PlacaVeiculo: 'ABC1D23',
        CnpjTransportadora: '11111111000111',
        NomeTransportadora: 'TransPorto Logística Ltda.',
        CnpjCliente: '22222222000122',
        NomeCliente: 'AgroGrãos Exportadora S.A.',
        Referencia: 'NAVIO-2026-01',
        TipoDocumentoLote: 'BL',
        NumeroDocumentoLote: 'BL-900100',
        Local: 'Box 01',
        DataMovimentacao: '2026/04/02 07:48:00',
        PesoMovimentado: 38200.0,
        Observacao: '1ª viagem do veículo ABC1D23 - Saída concluída (48 min)',
        DataStatus: '2026/04/02 07:48:00',
        Status: 1,
    },

    // 2. Placa ABC1D23 — 2ª Viagem concluída (retorno do mesmo veículo contabilizando novo giro)
    {
        Ticket: 'MOV-2026-00108',
        CnpjEmpresa: '00000000000100',
        NomeEmpresa: 'COPI Operações Portuárias S.A.',
        TipoMovimentacao: 'Entrada',
        PlacaVeiculo: 'ABC1D23',
        CnpjTransportadora: '11111111000111',
        NomeTransportadora: 'TransPorto Logística Ltda.',
        CnpjCliente: '22222222000122',
        NomeCliente: 'AgroGrãos Exportadora S.A.',
        Referencia: 'NAVIO-2026-01',
        TipoDocumentoLote: 'BL',
        NumeroDocumentoLote: 'BL-900100',
        Local: 'Box 02',
        DataMovimentacao: '2026/04/02 09:10:00',
        PesoMovimentado: 14500.0,
        Observacao: '2ª viagem do veículo ABC1D23 - Entrada',
        DataStatus: '2026/04/02 09:10:00',
        Status: 1,
    },
    {
        Ticket: 'MOV-2026-00108',
        CnpjEmpresa: '00000000000100',
        NomeEmpresa: 'COPI Operações Portuárias S.A.',
        TipoMovimentacao: 'Saída',
        PlacaVeiculo: 'ABC1D23',
        CnpjTransportadora: '11111111000111',
        NomeTransportadora: 'TransPorto Logística Ltda.',
        CnpjCliente: '22222222000122',
        NomeCliente: 'AgroGrãos Exportadora S.A.',
        Referencia: 'NAVIO-2026-01',
        TipoDocumentoLote: 'BL',
        NumeroDocumentoLote: 'BL-900100',
        Local: 'Box 02',
        DataMovimentacao: '2026/04/02 09:55:00',
        PesoMovimentado: 39100.0,
        Observacao: '2ª viagem do veículo ABC1D23 - Saída concluída (45 min)',
        DataStatus: '2026/04/02 09:55:00',
        Status: 1,
    },

    // 3. Placa FUS2G26 — Viagem concluída com Status = 2 (Alterado após correção de peso)
    {
        Ticket: 'MOV-2026-00102',
        CnpjEmpresa: '00000000000100',
        NomeEmpresa: 'COPI Operações Portuárias S.A.',
        TipoMovimentacao: 'Entrada',
        PlacaVeiculo: 'FUS2G26',
        CnpjTransportadora: '33333333000133',
        NomeTransportadora: 'NorteSul Transportes S.A.',
        CnpjCliente: '22222222000122',
        NomeCliente: 'AgroGrãos Exportadora S.A.',
        Referencia: 'NAVIO-2026-01',
        TipoDocumentoLote: 'BL',
        NumeroDocumentoLote: 'BL-900100',
        Local: 'Box 03',
        DataMovimentacao: '2026/04/02 08:00:00',
        PesoMovimentado: 15000.0,
        Observacao: 'Entrada regular Box 03',
        DataStatus: '2026/04/02 08:00:00',
        Status: 1,
    },
    {
        Ticket: 'MOV-2026-00102',
        CnpjEmpresa: '00000000000100',
        NomeEmpresa: 'COPI Operações Portuárias S.A.',
        TipoMovimentacao: 'Saída',
        PlacaVeiculo: 'FUS2G26',
        CnpjTransportadora: '33333333000133',
        NomeTransportadora: 'NorteSul Transportes S.A.',
        CnpjCliente: '22222222000122',
        NomeCliente: 'AgroGrãos Exportadora S.A.',
        Referencia: 'NAVIO-2026-01',
        TipoDocumentoLote: 'BL',
        NumeroDocumentoLote: 'BL-900100',
        Local: 'Box 03',
        DataMovimentacao: '2026/04/02 08:52:00',
        PesoMovimentado: 41500.0,
        Observacao: 'Registro alterado após alívio de sobrepeso na balança',
        DataStatus: '2026/04/02 09:05:00',
        Status: 2, // Alterado
    },

    // 4. Veículos ATUALMENTE NO GIRO (possuem Entrada ativa, sem Saída ainda)
    {
        Ticket: 'MOV-2026-00109',
        CnpjEmpresa: '00000000000100',
        NomeEmpresa: 'COPI Operações Portuárias S.A.',
        TipoMovimentacao: 'Entrada',
        PlacaVeiculo: 'CCO3A11',
        CnpjTransportadora: '11111111000111',
        NomeTransportadora: 'TransPorto Logística Ltda.',
        CnpjCliente: '44444444000144',
        NomeCliente: 'Fertilizantes Maranhão S.A.',
        Referencia: 'NAVIO-2026-01',
        TipoDocumentoLote: 'DI',
        NumeroDocumentoLote: 'DI-778899',
        Local: 'Box 01',
        DataMovimentacao: '2026/04/02 10:30:00',
        PesoMovimentado: 14800.0,
        Observacao: 'Em carregamento no Box 01 (Tempo Normal)',
        DataStatus: '2026/04/02 10:30:00',
        Status: 1,
    },
    {
        Ticket: 'MOV-2026-00110',
        CnpjEmpresa: '00000000000100',
        NomeEmpresa: 'COPI Operações Portuárias S.A.',
        TipoMovimentacao: 'Entrada',
        PlacaVeiculo: 'CCO4B22',
        CnpjTransportadora: '33333333000133',
        NomeTransportadora: 'NorteSul Transportes S.A.',
        CnpjCliente: '44444444000144',
        NomeCliente: 'Fertilizantes Maranhão S.A.',
        Referencia: 'NAVIO-2026-01',
        TipoDocumentoLote: 'DI',
        NumeroDocumentoLote: 'DI-778899',
        Local: 'Box 02',
        DataMovimentacao: '2026/04/02 09:40:00',
        PesoMovimentado: 15200.0,
        Observacao: 'Aguardando liberação de balança (Atenção)',
        DataStatus: '2026/04/02 09:40:00',
        Status: 1,
    },
    {
        Ticket: 'MOV-2026-00111',
        CnpjEmpresa: '00000000000100',
        NomeEmpresa: 'COPI Operações Portuárias S.A.',
        TipoMovimentacao: 'Entrada',
        PlacaVeiculo: 'CCO5C33',
        CnpjTransportadora: '55555555000155',
        NomeTransportadora: 'RodoGranel Brasil Ltda.',
        CnpjCliente: '22222222000122',
        NomeCliente: 'AgroGrãos Exportadora S.A.',
        Referencia: 'NAVIO-2026-01',
        TipoDocumentoLote: 'BL',
        NumeroDocumentoLote: 'BL-900100',
        Local: 'Box 03',
        DataMovimentacao: '2026/04/02 08:15:00',
        PesoMovimentado: 46800.0,
        Observacao: 'Retido para alívio de sobrepeso (Crítico)',
        DataStatus: '2026/04/02 08:15:00',
        Status: 1,
    },

    // 5. Registro Cancelado (Status = 3) — Não deve somar nos KPIs de Giro ou Volume!
    {
        Ticket: 'MOV-2026-00112',
        CnpjEmpresa: '00000000000100',
        NomeEmpresa: 'COPI Operações Portuárias S.A.',
        TipoMovimentacao: 'Entrada',
        PlacaVeiculo: 'CAN9X99',
        CnpjTransportadora: '55555555000155',
        NomeTransportadora: 'RodoGranel Brasil Ltda.',
        CnpjCliente: '22222222000122',
        NomeCliente: 'AgroGrãos Exportadora S.A.',
        Referencia: 'NAVIO-2026-01',
        TipoDocumentoLote: 'BL',
        NumeroDocumentoLote: 'BL-900100',
        Local: 'Box 01',
        DataMovimentacao: '2026/04/02 10:00:00',
        PesoMovimentado: 15000.0,
        Observacao: 'Ticket cancelado por erro de digitação no gate',
        DataStatus: '2026/04/02 10:05:00',
        Status: 3, // Cancelado
    },
];

/**
 * Executa a sincronização (API iPort -> MySQL ou Lote Simulado -> MySQL).
 */
const sincronizarMovimentacoes = async (
    {
        DataHoraInicial,
        DataHoraFinal,
        TipoMovimentacao = 1,
        unidade = 'VM',
        modoSimulado = false,
    } = {},
    dbExecutor = pool
) => {
    const chaveUnidade = String(unidade).toUpperCase();

    try {
        let registrosParaSalvar = [];
        let origemDados = 'api_iport';

        if (modoSimulado) {
            origemDados = 'contingencia_simulada';
            registrosParaSalvar = gerarLoteHomologacaoSimulado();
        } else {
            const respostaApi = await consultarMovimentacaoRodoviaria({
                DataHoraInicial,
                DataHoraFinal,
                TipoMovimentacao,
                unidade: chaveUnidade,
                sanitizar: true,
            });
            registrosParaSalvar = respostaApi.movimentacoes || [];
        }

        const resultadoBanco = await salvarLoteMovimentacoes(
            registrosParaSalvar,
            chaveUnidade,
            dbExecutor
        );

        const log = registrarLogSync({
            status: 'sucesso',
            origemDados,
            unidade: chaveUnidade,
            totalRecebido: resultadoBanco.totalRecebido,
            inseridos: resultadoBanco.inseridos,
            atualizados: resultadoBanco.atualizados,
            inalterados: resultadoBanco.inalterados,
        });

        return {
            status: 'ok',
            mensagem: `Sincronização concluída com sucesso (${origemDados}).`,
            sincronizacao: log,
        };
    } catch (error) {
        const logErro = registrarLogSync({
            status: 'erro',
            origemDados: modoSimulado ? 'contingencia_simulada' : 'api_iport',
            unidade: chaveUnidade,
            erro: error.message,
        });

        const err = new Error(error.message);
        err.logSync = logErro;
        throw err;
    }
};

const obterHistoricoSync = () => historicoSincronizacao;

module.exports = {
    gerarLoteHomologacaoSimulado,
    sincronizarMovimentacoes,
    obterHistoricoSync,
};

