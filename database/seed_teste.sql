-- ============================================================================
-- FUSION SQUAD — CARGA DE DADOS PARA O GRAFANA (SPRINT 1 e SPRINT 2)
-- Utiliza horários relativos ao momento atual (NOW()) para que os painéis do
-- Grafana funcionem imediatamente em qualquer filtro de tempo ("Last 6 hours").
-- ============================================================================

USE fusion_cco;

-- 1. Placa ABC1D23 — 1ª Viagem concluída no Box 01 (Entrada há 4h, Saída há 3h12m)
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00101', 'VM', 'Entrada', 'ABC1D23', 'Box 01',
    DATE_SUB(NOW(), INTERVAL 240 MINUTE), 14500.00, 1, DATE_SUB(NOW(), INTERVAL 240 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-2026-01', 'BL', 'BL-900100',
    '1ª viagem do veículo ABC1D23 - Entrada'
)
ON DUPLICATE KEY UPDATE
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    local_operacao = VALUES(local_operacao);

INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00101', 'VM', 'Saída', 'ABC1D23', 'Box 01',
    DATE_SUB(NOW(), INTERVAL 192 MINUTE), 38200.00, 1, DATE_SUB(NOW(), INTERVAL 192 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-2026-01', 'BL', 'BL-900100',
    '1ª viagem do veículo ABC1D23 - Saída concluída (48 min)'
)
ON DUPLICATE KEY UPDATE
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    local_operacao = VALUES(local_operacao);

-- 2. Placa ABC1D23 — 2ª Viagem concluída no Box 02 (Retorno do mesmo caminhão = 2º giro)
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00108', 'VM', 'Entrada', 'ABC1D23', 'Box 02',
    DATE_SUB(NOW(), INTERVAL 130 MINUTE), 14500.00, 1, DATE_SUB(NOW(), INTERVAL 130 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-2026-01', 'BL', 'BL-900100',
    '2ª viagem do veículo ABC1D23 - Entrada'
)
ON DUPLICATE KEY UPDATE
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    local_operacao = VALUES(local_operacao);

INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00108', 'VM', 'Saída', 'ABC1D23', 'Box 02',
    DATE_SUB(NOW(), INTERVAL 85 MINUTE), 39100.00, 1, DATE_SUB(NOW(), INTERVAL 85 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-2026-01', 'BL', 'BL-900100',
    '2ª viagem do veículo ABC1D23 - Saída concluída (45 min)'
)
ON DUPLICATE KEY UPDATE
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    local_operacao = VALUES(local_operacao);

-- 3. Placa FUS2G26 — Viagem concluída no Box 03 com Status = 2 (Alterado)
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00102', 'VM', 'Entrada', 'FUS2G26', 'Box 03',
    DATE_SUB(NOW(), INTERVAL 180 MINUTE), 15000.00, 1, DATE_SUB(NOW(), INTERVAL 180 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '33333333000133', 'NorteSul Transportes S.A.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-2026-01', 'BL', 'BL-900100',
    'Entrada regular Box 03'
)
ON DUPLICATE KEY UPDATE
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    local_operacao = VALUES(local_operacao);

INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00102', 'VM', 'Saída', 'FUS2G26', 'Box 03',
    DATE_SUB(NOW(), INTERVAL 128 MINUTE), 41500.00, 2, DATE_SUB(NOW(), INTERVAL 120 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '33333333000133', 'NorteSul Transportes S.A.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-2026-01', 'BL', 'BL-900100',
    'Registro alterado (Status=2) após ajuste de balança'
)
ON DUPLICATE KEY UPDATE
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    local_operacao = VALUES(local_operacao);

-- 4. VEÍCULOS ATUALMENTE NO GIRO (Possuem Entrada ativa e ainda NÃO possuem Saída)
-- 4.1. CCO3A11 no Box 01 há 25 minutos -> Status: Normal
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00109', 'VM', 'Entrada', 'CCO3A11', 'Box 01',
    DATE_SUB(NOW(), INTERVAL 25 MINUTE), 14800.00, 1, DATE_SUB(NOW(), INTERVAL 25 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
    '44444444000144', 'Fertilizantes Maranhão S.A.', 'NAVIO-2026-01', 'DI', 'DI-778899',
    'Em carregamento no Box 01 (Tempo Normal)'
)
ON DUPLICATE KEY UPDATE
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    local_operacao = VALUES(local_operacao);

-- 4.2. CCO4B22 no Box 02 há 75 minutos -> Status: Atenção (>= 60 min)
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00110', 'VM', 'Entrada', 'CCO4B22', 'Box 02',
    DATE_SUB(NOW(), INTERVAL 75 MINUTE), 15200.00, 1, DATE_SUB(NOW(), INTERVAL 75 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '33333333000133', 'NorteSul Transportes S.A.',
    '44444444000144', 'Fertilizantes Maranhão S.A.', 'NAVIO-2026-01', 'DI', 'DI-778899',
    'Fila de pesagem no Box 02 (Atenção: > 60 min)'
)
ON DUPLICATE KEY UPDATE
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    local_operacao = VALUES(local_operacao);

-- 4.3. CCO5C33 no Box 03 há 145 minutos e 46.800 kg -> Status: Crítico (Sobrepeso)
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00111', 'VM', 'Entrada', 'CCO5C33', 'Box 03',
    DATE_SUB(NOW(), INTERVAL 145 MINUTE), 46800.00, 1, DATE_SUB(NOW(), INTERVAL 145 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '55555555000155', 'RodoGranel Brasil Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-2026-01', 'BL', 'BL-900100',
    'Retido para alívio de sobrepeso no Box 03 (Crítico)'
)
ON DUPLICATE KEY UPDATE
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    local_operacao = VALUES(local_operacao);

-- 5. Registro Cancelado (Status = 3) — Ignorado automaticamente pelas Views de KPIs
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00112', 'VM', 'Entrada', 'CAN9X99', 'Box 01',
    DATE_SUB(NOW(), INTERVAL 50 MINUTE), 15000.00, 3, DATE_SUB(NOW(), INTERVAL 45 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '55555555000155', 'RodoGranel Brasil Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-2026-01', 'BL', 'BL-900100',
    'Ticket cancelado por erro no gate (Status=3)'
)
ON DUPLICATE KEY UPDATE
    data_movimentacao = VALUES(data_movimentacao),
    peso_movimentado = VALUES(peso_movimentado),
    status = VALUES(status),
    local_operacao = VALUES(local_operacao);

-- 6. Consulta final de validação da View de KPIs
SELECT * FROM vw_kpis_operacionais;
