-- ============================================================================
-- FUSION SQUAD — TESTE DE INSERÇÃO MANUAL NO MYSQL (SPRINT 1)
-- Baseado no exemplo oficial da documentação da API iPort (Página 7)
-- ============================================================================

USE fusion_cco;

-- 1. Inserção de registro de Entrada (Baseado no Exemplo Oficial do PDF)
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
    observacao
) VALUES (
    'MOV-2026-00001',
    'VM',
    'Entrada',
    'ABC1D23',
    'Box 03',
    '2026-04-01 08:30:00',
    15000.00,
    1,
    '2026-04-01 08:30:00',
    '00000000000100',
    'Empresa Exemplo S.A.',
    '11111111000111',
    'Transportadora Exemplo Ltda.',
    '22222222000122',
    'Cliente Exemplo S.A.',
    'REF-2026-0001',
    'DI',
    '2600012345',
    'Registro de teste — Entrada no terminal'
)
ON DUPLICATE KEY UPDATE
    placa_veiculo = VALUES(placa_veiculo),
    local_operacao = VALUES(local_operacao),
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    data_status = VALUES(data_status),
    observacao = VALUES(observacao);

-- 2. Inserção de registro de Saída correspondente para simulação de Giro do Veículo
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
    observacao
) VALUES (
    'MOV-2026-00001',
    'VM',
    'Saída',
    'ABC1D23',
    'Box 03',
    '2026-04-01 09:45:00',
    42000.00,
    1,
    '2026-04-01 09:45:00',
    '00000000000100',
    'Empresa Exemplo S.A.',
    '11111111000111',
    'Transportadora Exemplo Ltda.',
    '22222222000122',
    'Cliente Exemplo S.A.',
    'REF-2026-0001',
    'DI',
    '2600012345',
    'Registro de teste — Saída do terminal'
)
ON DUPLICATE KEY UPDATE
    placa_veiculo = VALUES(placa_veiculo),
    local_operacao = VALUES(local_operacao),
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    data_status = VALUES(data_status),
    observacao = VALUES(observacao);

-- 3. Consulta de validação dos campos essenciais (Ticket, placa, local, data, peso e status)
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
    CASE status
        WHEN 1 THEN 'Ativo'
        WHEN 2 THEN 'Alterado'
        WHEN 3 THEN 'Cancelado'
        ELSE 'Desconhecido'
    END AS status_descricao
FROM movimentacoes_rodoviarias
ORDER BY data_movimentacao ASC;

