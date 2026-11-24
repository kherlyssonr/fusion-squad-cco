-- ============================================================================
-- FUSION SQUAD — CARGA DE DADOS PARA O GRAFANA (SPRINT 2 & SPRINT 3)
-- Alinhada aos 3 Fluxos Oficiais da Apresentação COPI ("Da Operação à Inovação")
-- e à Norma de Atracação EMAP 2026 (Cap. 9):
--   • Terminais / Unidades: VM, COPISI e TIPA
--   • Cais (Berços 99 [310 t/h], 101 [458 t/h mecanizado], 102 [280 t/h]):
--     SLA Ciclo Cais (Slide 2): Carregamento ~60 min | Retorno ~120 min
--   • Armazém / AZ Porto (Boxes 01 [250 t/h padrão] e 02 [200 t/h Ureia]):
--     SLA Expedição Rodoviária (Slide 5): Carregamento ~13 min | Gate-in ao Gate-out ~30 min
-- ============================================================================

USE fusion_cco;

-- Limpa registros antigos de dias anteriores para que o cálculo de horas da operação (t/h)
-- reflita exatamente o turno atual de 6 horas (Art. 10.6 Norma EMAP) no Grafana
TRUNCATE TABLE movimentacoes_rodoviarias;

-- 1. Placa ABC1D23 — 1ª Viagem concluída no Cais - Berço 101 (Terminal VM | Operação: NAVIO-101-CARVAO | Prancha EMAP: 458 t/h)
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
    '1ª viagem ABC1D23 - Entrada PAN / Registro TOS-SICOPI (Berço 101)'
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
    '1ª viagem ABC1D23 - 2ª Pesagem Balança / Saída PAN concluída (45 min)'
);

-- 2. Placa ABC1D23 — 2ª Viagem concluída no Armazém AZ - Box 01 (Terminal VM | Operação: EXP-AZ-PORTO | Prancha COPI: 250 t/h)
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00108', 'VM', 'Entrada', 'ABC1D23', 'AZ - Box 01',
    DATE_SUB(NOW(), INTERVAL 95 MINUTE), 14500.00, 1, DATE_SUB(NOW(), INTERVAL 95 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
    '22222222000122', 'AgroGrãos Exportadora S.A.', 'EXP-AZ-PORTO', 'BL', 'BL-900100',
    '2ª viagem ABC1D23 - Gate-in e 1ª Pesagem Tara no Armazém AZ (Box 01)'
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
    '2ª viagem ABC1D23 - Gate-out Expedição Armazém AZ concluída (25 min <= SLA 30m)'
);

-- 3. Placa FUS2G26 — Viagem concluída no Cais - Berço 102 com Status = 2 (Terminal COPISI | Operação: NAVIO-102-GRAOS | Prancha EMAP: 280 t/h)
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
    'Entrada PAN e Registro TOS-SICOPI no Cais - Berço 102 (COPISI)'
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
    'Registro alterado (Status=2) após 2ª pesagem na balança do Cais Berço 102'
);

-- 4. VEÍCULOS ATUALMENTE NO GIRO (Possuem Entrada ativa e ainda NÃO possuem Saída)
-- 4.1. CCO3A11 no Cais - Berço 101 (Terminal VM | Operação: NAVIO-101-CARVAO) há 25 min -> Status: Normal (SLA Carregamento Cais ~60 min)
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
    'Placa registrada no TOS/SICOPI — Em carregamento no Funil (SLA Cais ~1h)'
);

-- 4.2. CCO4B22 no Armazém AZ - Box 02 (Terminal COPISI | Operação: EXP-AZ-UREIA) há 42 min -> Status: Atenção (SLA Armazém Gate-in/out ~30 min)
INSERT INTO movimentacoes_rodoviarias (
    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
    data_movimentacao, peso_movimentado, status, data_status,
    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
) VALUES (
    'MOV-2026-00110', 'COPISI', 'Entrada', 'CCO4B22', 'AZ - Box 02',
    DATE_SUB(NOW(), INTERVAL 42 MINUTE), 15200.00, 1, DATE_SUB(NOW(), INTERVAL 42 MINUTE),
    '00000000000100', 'COPI Operações Portuárias S.A.', '33333333000133', 'NorteSul Transportes S.A.',
    '44444444000144', 'Fertilizantes Maranhão S.A.', 'EXP-AZ-UREIA', 'DI', 'DI-778899',
    'Carregamento de Ureia (Prancha 200 t/h por higroscopicidade) — Acima do SLA de 30 min do AZ'
);

-- 4.3. CCO5C33 no Cais - Berço 99 (Terminal TIPA | Operação: NAVIO-99-FERT) há 145 min e 46.800 kg -> Status: Crítico (Sobrepeso)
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
    'Retido na 2ª pesagem (Balança Cais Berço 99) para alívio de sobrepeso (> 45t / Ciclo > 2h)'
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
