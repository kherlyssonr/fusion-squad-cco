-- ============================================================================
-- FUSION SQUAD — CARGA DE DADOS PARA O GRAFANA (SPRINT 2 & SPRINT 3)
-- Contempla simultaneamente:
--   • Terminais / Unidades: VM, COPISI e TIPA
--   • Cais (Berços e Múltiplas Operações/Navios): Cais - Berço 99, Cais - Berço 101, Cais - Berço 102
--   • Armazém / AZ Porto (Boxes): AZ - Box 01, AZ - Box 02
-- Utiliza horários relativos ao momento atual (NOW()) para que os painéis do
-- Grafana funcionem imediatamente em qualquer filtro de tempo ("Last 6 hours").
-- ============================================================================

USE fusion_cco;

-- Limpa registros antigos de dias anteriores para que o cálculo de horas da operação (t/h)
-- reflita exatamente o turno atual de demonstração no Grafana
TRUNCATE TABLE movimentacoes_rodoviarias;

-- 1. Placa ABC1D23 — 1ª Viagem concluída no Cais - Berço 101 (Terminal VM | Operação: NAVIO-101-CARVAO)
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00101', 'VM', 'Entrada', 'ABC1D23', 'Cais - Berço 101',
    DATE_SUB(NOW(), INTERVAL 180 MINUTE), 14500.00, 1, DATE_SUB(NOW(), INTERVAL 180 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-101-CARVAO', 'BL', 'BL-900100',
    '1ª viagem ABC1D23 - Descarga de Navio no Cais (Berço 101)'
);

INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00101', 'VM', 'Saída', 'ABC1D23', 'Cais - Berço 101',
    DATE_SUB(NOW(), INTERVAL 135 MINUTE), 38200.00, 1, DATE_SUB(NOW(), INTERVAL 135 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-101-CARVAO', 'BL', 'BL-900100',
    '1ª viagem ABC1D23 - Saída concluída do Cais Berço 101 (45 min)'
);

-- 2. Placa ABC1D23 — 2ª Viagem concluída no Armazém AZ - Box 01 (Terminal VM | Operação: EXP-AZ-PORTO)
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00108', 'VM', 'Entrada', 'ABC1D23', 'AZ - Box 01',
    DATE_SUB(NOW(), INTERVAL 110 MINUTE), 14500.00, 1, DATE_SUB(NOW(), INTERVAL 110 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'EXP-AZ-PORTO', 'BL', 'BL-900100',
    '2ª viagem ABC1D23 - Entrada no Armazém AZ (Box 01)'
);

INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00108', 'VM', 'Saída', 'ABC1D23', 'AZ - Box 01',
    DATE_SUB(NOW(), INTERVAL 70 MINUTE), 39100.00, 1, DATE_SUB(NOW(), INTERVAL 70 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'EXP-AZ-PORTO', 'BL', 'BL-900100',
    '2ª viagem ABC1D23 - Saída concluída do Armazém AZ Box 01 (40 min)'
);

-- 3. Placa FUS2G26 — Viagem concluída no Cais - Berço 102 com Status = 2 (Terminal COPISI | Operação: NAVIO-102-GRAOS)
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00102', 'COPISI', 'Entrada', 'FUS2G26', 'Cais - Berço 102',
    DATE_SUB(NOW(), INTERVAL 150 MINUTE), 15000.00, 1, DATE_SUB(NOW(), INTERVAL 150 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '33333333000133', 'NorteSul Transportes S.A.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-102-GRAOS', 'BL', 'BL-900100',
    'Entrada regular Cais - Berço 102 (Terminal COPISI)'
);

INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00102', 'COPISI', 'Saída', 'FUS2G26', 'Cais - Berço 102',
    DATE_SUB(NOW(), INTERVAL 95 MINUTE), 41500.00, 2, DATE_SUB(NOW(), INTERVAL 90 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '33333333000133', 'NorteSul Transportes S.A.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-102-GRAOS', 'BL', 'BL-900100',
    'Registro alterado (Status=2) após ajuste de balança no Cais Berço 102'
);

-- 4. VEÍCULOS ATUALMENTE NO GIRO (Possuem Entrada ativa e ainda NÃO possuem Saída)
-- 4.1. CCO3A11 no Cais - Berço 101 (Terminal VM | Operação: NAVIO-101-CARVAO) há 25 minutos -> Status: Normal
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00109', 'VM', 'Entrada', 'CCO3A11', 'Cais - Berço 101',
    DATE_SUB(NOW(), INTERVAL 25 MINUTE), 14800.00, 1, DATE_SUB(NOW(), INTERVAL 25 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
    '44444444000144', 'Fertilizantes Maranhão S.A.', 'NAVIO-101-CARVAO', 'DI', 'DI-778899',
    'Operação de Cais no Berço 101 (Tempo Normal)'
);

-- 4.2. CCO4B22 no Armazém AZ - Box 02 (Terminal COPISI | Operação: EXP-AZ-PORTO) há 75 minutos -> Status: Atenção (>= 60 min)
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00110', 'COPISI', 'Entrada', 'CCO4B22', 'AZ - Box 02',
    DATE_SUB(NOW(), INTERVAL 75 MINUTE), 15200.00, 1, DATE_SUB(NOW(), INTERVAL 75 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '33333333000133', 'NorteSul Transportes S.A.',
    '44444444000144', 'Fertilizantes Maranhão S.A.', 'EXP-AZ-PORTO', 'DI', 'DI-778899',
    'Fila de carregamento no Armazém AZ - Box 02 (Atenção: > 60 min)'
);

-- 4.3. CCO5C33 no Cais - Berço 99 (Terminal TIPA | Operação: NAVIO-99-FERT) há 145 minutos e 46.800 kg -> Status: Crítico (Sobrepeso)
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00111', 'TIPA', 'Entrada', 'CCO5C33', 'Cais - Berço 99',
    DATE_SUB(NOW(), INTERVAL 145 MINUTE), 46800.00, 1, DATE_SUB(NOW(), INTERVAL 145 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '55555555000155', 'RodoGranel Brasil Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'NAVIO-99-FERT', 'BL', 'BL-900100',
    'Retido para alívio de sobrepeso na balança do Cais - Berço 99 (Crítico)'
);

-- 5. Registro Cancelado (Status = 3) — Ignorado automaticamente pelas Views de KPIs
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00112', 'VM', 'Entrada', 'CAN9X99', 'AZ - Box 01',
    DATE_SUB(NOW(), INTERVAL 50 MINUTE), 15000.00, 3, DATE_SUB(NOW(), INTERVAL 45 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '55555555000155', 'RodoGranel Brasil Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'EXP-AZ-PORTO', 'BL', 'BL-900100',
    'Ticket cancelado por erro no gate (Status=3)'
);

-- 6. Consulta final de validação da View de KPIs
SELECT * FROM vw_kpis_operacionais;
