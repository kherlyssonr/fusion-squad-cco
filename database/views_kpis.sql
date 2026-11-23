-- ============================================================================
-- FUSION SQUAD — VIEWS E PARÂMETROS DE KPIS DO MVP (SPRINT 2 & SPRINT 3)
-- Contempla todos os 6 Indicadores Obrigatórios confirmados pela COPI (Q&A #15),
-- indicadores de Prancha (Norma EMAP Cap. 9), Sobrepeso (Figuras A4 e A6)
-- e separação operacional por Terminal (VM, COPISI, TIPA), Ambiente (Cais vs. Armazém AZ),
-- Berço/Box e Operação/Navio (Feedback COPI):
-- 1. Quantidade de veículos no giro
-- 2. Produtividade (t/h)
-- 3. Comparação da produtividade real versus prancha/meta (% e Status)
-- 4. Volume realizado em tempo real
-- 5. Volume manifestado x volume realizado (com alerta automático ao atingir/ultrapassar)
-- 6. Alertas operacionais (Tempo de giro, Sobrepeso, Prancha e Volume) + Viagens por Placa
-- ============================================================================

USE fusion_cco;

-- ----------------------------------------------------------------------------
-- 1. Tabela de Parâmetros Operacionais (Prancha/Meta, Volume Manifestado e SLAs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS parametros_operacao (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    referencia VARCHAR(60) NOT NULL UNIQUE COMMENT 'Código da operação/navio ou local (ex: PADRAO, NAVIO-101-CARVAO)',
    descricao VARCHAR(150) NOT NULL DEFAULT 'Operação Padrão CCO',
    volume_manifestado_ton DECIMAL(12, 2) NOT NULL DEFAULT 150.00 COMMENT 'Volume planejado/autorizado em toneladas',
    meta_prancha_ton_hora DECIMAL(10, 2) NOT NULL DEFAULT 40.00 COMMENT 'Meta de produtividade (Prancha) em toneladas/hora',
    limite_atencao_min INT UNSIGNED NOT NULL DEFAULT 60 COMMENT 'Tempo no giro (min) para status Atenção',
    limite_critico_min INT UNSIGNED NOT NULL DEFAULT 120 COMMENT 'Tempo no giro (min) para status Crítico',
    limite_sobrepeso_kg DECIMAL(12, 2) NOT NULL DEFAULT 45000.00 COMMENT 'Limite de peso (kg) para alerta de sobrepeso',
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insere parâmetros padrão e referências da Norma EMAP Cap. 9 (Figura A4 do Desafio 02)
INSERT INTO parametros_operacao (
    referencia,
    descricao,
    volume_manifestado_ton,
    meta_prancha_ton_hora,
    limite_atencao_min,
    limite_critico_min,
    limite_sobrepeso_kg
) VALUES
    ('PADRAO', 'Parâmetros Operacionais Consolidados — CCO COPI', 150.00, 40.00, 60, 120, 45000.00),
    ('EMAP-BERCO-99', 'Norma EMAP Cap. 9 — Berço 99 (Fertilizantes - 2 ternos)', 4500.00, 310.00, 60, 120, 45000.00),
    ('EMAP-BERCO-101', 'Norma EMAP Cap. 9 — Berço 101 (Carvão mineral - mecanizado)', 6500.00, 458.00, 60, 120, 45000.00),
    ('EMAP-BERCO-102', 'Norma EMAP Cap. 9 — Berço 102 (Trigo e arroz - 2 ternos)', 3000.00, 280.00, 60, 120, 45000.00),
    ('EMAP-EXPEDICAO', 'Norma EMAP Cap. 9 — Expedição Rodoviária (Armazém AZ Porto)', 4200.00, 300.00, 60, 120, 45000.00)
ON DUPLICATE KEY UPDATE
    descricao = VALUES(descricao),
    volume_manifestado_ton = VALUES(volume_manifestado_ton),
    meta_prancha_ton_hora = VALUES(meta_prancha_ton_hora),
    limite_atencao_min = VALUES(limite_atencao_min),
    limite_critico_min = VALUES(limite_critico_min),
    limite_sobrepeso_kg = VALUES(limite_sobrepeso_kg);

-- ----------------------------------------------------------------------------
-- 2. View: vw_veiculos_no_giro
-- Lista veículos com Entrada válida (status 1 ou 2) que ainda NÃO possuem Saída
-- válida para o mesmo Ticket. Ignora registros Cancelados (status = 3).
-- Inclui coluna aditiva `ambiente_operacao` ('Cais (Berços)' vs. 'Armazém / AZ (Boxes)').
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_veiculos_no_giro AS
SELECT
    e.ticket,
    e.unidade,
    e.placa_veiculo,
    COALESCE(e.local_operacao, 'Não informado') AS local_operacao,
    CASE
        WHEN COALESCE(e.local_operacao, '') LIKE '%Berço%'
          OR COALESCE(e.local_operacao, '') LIKE '%Berco%'
          OR COALESCE(e.local_operacao, '') LIKE '%Cais%'
        THEN 'Cais (Berços)'
        ELSE 'Armazém / AZ (Boxes)'
    END AS ambiente_operacao,
    e.data_movimentacao AS data_entrada,
    e.peso_movimentado AS peso_entrada_kg,
    e.nome_transportadora,
    e.nome_cliente,
    e.referencia,
    e.status AS status_registro,
    TIMESTAMPDIFF(
        MINUTE,
        e.data_movimentacao,
        GREATEST(NOW(), e.data_movimentacao)
    ) AS tempo_permanencia_min,
    CASE
        WHEN e.peso_movimentado > 45000 THEN 'Crítico (Sobrepeso)'
        WHEN TIMESTAMPDIFF(MINUTE, e.data_movimentacao, GREATEST(NOW(), e.data_movimentacao)) >= 120 THEN 'Crítico'
        WHEN TIMESTAMPDIFF(MINUTE, e.data_movimentacao, GREATEST(NOW(), e.data_movimentacao)) >= 60 THEN 'Atenção'
        ELSE 'Normal'
    END AS nivel_alerta,
    e.observacao
FROM movimentacoes_rodoviarias e
LEFT JOIN movimentacoes_rodoviarias s
    ON s.ticket = e.ticket
    AND s.tipo_movimentacao = 'Saída'
    AND s.status IN (1, 2)
WHERE e.tipo_movimentacao = 'Entrada'
  AND e.status IN (1, 2)
  AND s.id IS NULL;

-- ----------------------------------------------------------------------------
-- 3. View: vw_viagens_por_veiculo (Q&A Pergunta 15 — Contagem de Giros por Placa)
-- Contabiliza quantas viagens (giros) cada placa realizou e o volume transportado.
-- Inclui colunas aditivas de unidade, ambiente, último local e referência.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_viagens_por_veiculo AS
SELECT
    m.placa_veiculo,
    MAX(m.nome_transportadora) AS nome_transportadora,
    COUNT(DISTINCT CASE WHEN m.tipo_movimentacao = 'Entrada' THEN m.ticket END) AS total_entradas,
    COUNT(DISTINCT CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.ticket END) AS viagens_concluidas,
    ROUND(
        SUM(CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.peso_movimentado ELSE 0 END) / 1000,
        2
    ) AS volume_realizado_ton,
    MAX(m.data_movimentacao) AS ultima_movimentacao,
    MAX(m.unidade) AS unidade,
    MAX(COALESCE(m.local_operacao, 'Não informado')) AS local_operacao,
    CASE
        WHEN MAX(COALESCE(m.local_operacao, '')) LIKE '%Berço%'
          OR MAX(COALESCE(m.local_operacao, '')) LIKE '%Berco%'
          OR MAX(COALESCE(m.local_operacao, '')) LIKE '%Cais%'
        THEN 'Cais (Berços)'
        ELSE 'Armazém / AZ (Boxes)'
    END AS ambiente_operacao,
    MAX(COALESCE(m.referencia, 'NAVIO-2026-01')) AS referencia
FROM movimentacoes_rodoviarias m
WHERE m.status IN (1, 2)
GROUP BY m.placa_veiculo
ORDER BY viagens_concluidas DESC, volume_realizado_ton DESC;

-- ----------------------------------------------------------------------------
-- 4. View: vw_movimentacao_por_local
-- Agrupa veículos no giro, viagens concluídas, volume e desempenho de prancha
-- tanto para Berços do Cais quanto para Boxes do Armazém (AZ), mantendo todas
-- as colunas originais e adicionando unidade, ambiente_operacao e referencia.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_movimentacao_por_local AS
SELECT
    COALESCE(m.local_operacao, 'Não informado') AS local_operacao,
    COUNT(DISTINCT CASE
        WHEN m.tipo_movimentacao = 'Entrada'
         AND NOT EXISTS (
             SELECT 1 FROM movimentacoes_rodoviarias s
             WHERE s.ticket = m.ticket
               AND s.tipo_movimentacao = 'Saída'
               AND s.status IN (1, 2)
         )
        THEN m.ticket
    END) AS veiculos_no_giro,
    COUNT(DISTINCT CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.ticket END) AS viagens_concluidas,
    ROUND(
        SUM(CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.peso_movimentado ELSE 0 END) / 1000,
        2
    ) AS volume_realizado_ton,
    ROUND(
        (SUM(CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.peso_movimentado ELSE 0 END) / 1000)
        / GREATEST(
            TIMESTAMPDIFF(MINUTE, MIN(m.data_movimentacao), MAX(m.data_movimentacao)) / 60.0,
            1.0
        ),
        2
    ) AS produtividade_ton_hora,
    15.00 AS meta_prancha_ton_hora,
    ROUND(
        (
            (SUM(CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.peso_movimentado ELSE 0 END) / 1000)
            / GREATEST(
                TIMESTAMPDIFF(MINUTE, MIN(m.data_movimentacao), MAX(m.data_movimentacao)) / 60.0,
                1.0
            )
        ) / 15.00 * 100,
        1
    ) AS percentual_prancha,
    CASE
        WHEN (
            (SUM(CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.peso_movimentado ELSE 0 END) / 1000)
            / GREATEST(
                TIMESTAMPDIFF(MINUTE, MIN(m.data_movimentacao), MAX(m.data_movimentacao)) / 60.0,
                1.0
            )
        ) >= 15.00 THEN 'Na meta'
        ELSE 'Abaixo da meta'
    END AS status_prancha,
    MAX(m.unidade) AS unidade,
    CASE
        WHEN MAX(COALESCE(m.local_operacao, 'Não informado')) LIKE '%Berço%'
          OR MAX(COALESCE(m.local_operacao, 'Não informado')) LIKE '%Berco%'
          OR MAX(COALESCE(m.local_operacao, 'Não informado')) LIKE '%Cais%'
        THEN 'Cais (Berços)'
        ELSE 'Armazém / AZ (Boxes)'
    END AS ambiente_operacao,
    MAX(COALESCE(m.referencia, 'NAVIO-2026-01')) AS referencia
FROM movimentacoes_rodoviarias m
WHERE m.status IN (1, 2)
GROUP BY COALESCE(m.local_operacao, 'Não informado')
ORDER BY local_operacao ASC;

-- ----------------------------------------------------------------------------
-- 5. View: vw_kpis_operacionais
-- Consolida os 6 KPIs obrigatórios do MVP + Alerta de Volume Manifestado x Realizado
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_kpis_operacionais AS
SELECT
    p.referencia AS parametro_referencia,
    (SELECT COUNT(*) FROM vw_veiculos_no_giro) AS veiculos_no_giro,
    (SELECT COUNT(*) FROM vw_veiculos_no_giro WHERE nivel_alerta LIKE 'Crítico%' OR nivel_alerta = 'Atenção') AS veiculos_com_alerta,
    COUNT(DISTINCT CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.ticket END) AS viagens_concluidas,
    COUNT(DISTINCT m.placa_veiculo) AS veiculos_distintos_atendidos,
    ROUND(
        COALESCE(SUM(CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.peso_movimentado ELSE 0 END), 0) / 1000,
        2
    ) AS volume_realizado_ton,
    p.volume_manifestado_ton,
    ROUND(
        (COALESCE(SUM(CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.peso_movimentado ELSE 0 END), 0) / 1000)
        / NULLIF(p.volume_manifestado_ton, 0) * 100,
        2
    ) AS percentual_volume_manifestado,
    CASE
        WHEN (COALESCE(SUM(CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.peso_movimentado ELSE 0 END), 0) / 1000) >= p.volume_manifestado_ton
            THEN 'CRÍTICO: VOLUME MANIFESTADO ATINGIDO/ULTRAPASSADO'
        WHEN (COALESCE(SUM(CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.peso_movimentado ELSE 0 END), 0) / 1000) >= (p.volume_manifestado_ton * 0.90)
            THEN 'ATENÇÃO: VOLUME PRÓXIMO DO MANIFESTADO (>= 90%)'
        ELSE 'NORMAL'
    END AS alerta_controle_volume,
    ROUND(
        (COALESCE(SUM(CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.peso_movimentado ELSE 0 END), 0) / 1000)
        / GREATEST(
            TIMESTAMPDIFF(MINUTE, MIN(m.data_movimentacao), MAX(m.data_movimentacao)) / 60.0,
            1.0
        ),
        2
    ) AS produtividade_ton_hora,
    p.meta_prancha_ton_hora,
    ROUND(
        (
            (COALESCE(SUM(CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.peso_movimentado ELSE 0 END), 0) / 1000)
            / GREATEST(
                TIMESTAMPDIFF(MINUTE, MIN(m.data_movimentacao), MAX(m.data_movimentacao)) / 60.0,
                1.0
            )
        ) / NULLIF(p.meta_prancha_ton_hora, 0) * 100,
        1
    ) AS percentual_prancha,
    CASE
        WHEN (
            (COALESCE(SUM(CASE WHEN m.tipo_movimentacao = 'Saída' THEN m.peso_movimentado ELSE 0 END), 0) / 1000)
            / GREATEST(
                TIMESTAMPDIFF(MINUTE, MIN(m.data_movimentacao), MAX(m.data_movimentacao)) / 60.0,
                1.0
            )
        ) >= p.meta_prancha_ton_hora THEN 'Na meta'
        ELSE 'Abaixo da meta'
    END AS status_prancha,
    (SELECT COUNT(*) FROM vw_veiculos_no_giro WHERE nivel_alerta LIKE '%Sobrepeso%') AS veiculos_com_sobrepeso,
    DATE_FORMAT(NOW(), '%H:%i:%s') AS ultima_atualizacao
FROM parametros_operacao p
LEFT JOIN movimentacoes_rodoviarias m
    ON m.status IN (1, 2)
WHERE p.referencia = 'PADRAO'
GROUP BY p.id, p.referencia, p.volume_manifestado_ton, p.meta_prancha_ton_hora;
