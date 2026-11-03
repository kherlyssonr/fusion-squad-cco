-- ============================================================================
-- FUSION SQUAD — MONITORAMENTO OPERACIONAL DO CCO (SPRINT 1)
-- Script Inicial de Estrutura do Banco de Dados (MySQL 8.0+)
-- Baseado em: COPI - API Integração de Movimentação Rodoviária - v1.0
-- ============================================================================

CREATE DATABASE IF NOT EXISTS fusion_cco
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE fusion_cco;

-- ----------------------------------------------------------------------------
-- Tabela: movimentacoes_rodoviarias
-- Armazena os registros de Entrada e Saída retornados pela API do iPort.
-- Observação LGPD/Sprint 1: Dados pessoais do motorista (Nome/CPF/CNH) não são
-- persistidos pois não são necessários para os KPIs operacionais do Grafana.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS movimentacoes_rodoviarias (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT 'Chave primária interna do banco',
    ticket VARCHAR(50) NOT NULL COMMENT 'Identificador único da movimentação no iPort (Campo: Ticket)',
    unidade ENUM('VM', 'COPISI', 'TIPA') NOT NULL DEFAULT 'VM' COMMENT 'Unidade COPI de origem da consulta',
    tipo_movimentacao ENUM('Entrada', 'Saída') NOT NULL COMMENT 'Tipo da movimentação do veículo (Campo: TipoMovimentacao)',
    placa_veiculo VARCHAR(15) NOT NULL COMMENT 'Placa do veículo — principal identificador para cálculo de giro (Campo: PlacaVeiculo)',
    local_operacao VARCHAR(80) NULL COMMENT 'Identificação do local físico da operação, ex: Box 03 (Campo: Local)',
    data_movimentacao DATETIME NOT NULL COMMENT 'Data e hora da movimentação de entrada ou saída (Campo: DataMovimentacao)',
    peso_movimentado DECIMAL(12, 2) NULL DEFAULT 0.00 COMMENT 'Peso movimentado na operação em kg (Campo: PesoMovimentado)',
    status TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Situação do registro: 1 = Ativo, 2 = Alterado, 3 = Cancelado (Campo: Status)',
    data_status DATETIME NULL COMMENT 'Data e hora da criação ou correção do complemento (Campo: DataStatus)',
    cnpj_empresa VARCHAR(20) NULL COMMENT 'CNPJ da Empresa (Campo: CnpjEmpresa)',
    nome_empresa VARCHAR(150) NULL COMMENT 'Razão Social da Empresa (Campo: NomeEmpresa)',
    cnpj_transportadora VARCHAR(20) NULL COMMENT 'CNPJ da transportadora (Campo: CnpjTransportadora)',
    nome_transportadora VARCHAR(150) NULL COMMENT 'Razão Social da transportadora (Campo: NomeTransportadora)',
    cnpj_cliente VARCHAR(20) NULL COMMENT 'CNPJ do cliente (Campo: CnpjCliente)',
    nome_cliente VARCHAR(150) NULL COMMENT 'Razão Social do cliente (Campo: NomeCliente)',
    referencia VARCHAR(60) NULL COMMENT 'Referência do processo interno do iPort (Campo: Referencia)',
    tipo_documento_lote VARCHAR(30) NULL COMMENT 'Tipo do documento do lote, ex: DI, BL (Campo: TipoDocumentoLote)',
    numero_documento_lote VARCHAR(60) NULL COMMENT 'Número do documento do lote (Campo: NumeroDocumentoLote)',
    tipo_documento_agendamento VARCHAR(30) NULL COMMENT 'Tipo do documento adicional do agendamento (Campo: TipoDocumentoAgendamento)',
    numero_documento_agendamento VARCHAR(60) NULL COMMENT 'Número do documento adicional do agendamento (Campo: NumeroDocumentoAgendamento)',
    observacao VARCHAR(255) NULL COMMENT 'Informações complementares, ex: Pedido MIC, Proteus (Campo: Observacao)',
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Data/hora de inserção do registro no banco local',
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Data/hora da última atualização local',

    -- Chave candidata garantindo que o mesmo Ticket + TipoMovimentacao não seja duplicado
    UNIQUE KEY uk_ticket_tipo (ticket, tipo_movimentacao),

    -- Índices para acelerar consultas dos painéis do Grafana (giro por placa, janelas de tempo e status)
    INDEX idx_placa_data (placa_veiculo, data_movimentacao),
    INDEX idx_data_movimentacao (data_movimentacao),
    INDEX idx_status (status),
    INDEX idx_local_operacao (local_operacao)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

