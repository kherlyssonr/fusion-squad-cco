# Estrutura do Banco de Dados (MySQL) e Views do Grafana — Sprints 1 e 2

Documentação referente aos cards **`[Banco] Preparar estrutura inicial do MySQL` (Sprint 1)** e **`[Banco / Dados] Criar Views SQL e cálculos dos KPIs do MVP` (Sprint 2)**.

---

## 1. Arquivos SQL na Pasta `database/`

| Arquivo | Função |
| :--- | :--- |
| [`schema.sql`](./schema.sql) | Cria o banco `fusion_cco` e a tabela principal `movimentacoes_rodoviarias` com chave única `(ticket, tipo_movimentacao)`. |
| [`views_kpis.sql`](./views_kpis.sql) | Cria a tabela `parametros_operacao` (Volume Manifestado, Prancha e SLAs) e as **4 Views SQL** prontas para o Grafana. |
| [`seed_teste.sql`](./seed_teste.sql) | Insere registros iniciais de Entrada e Saída para validação rápida do banco. |

---

## 2. Tabelas do Banco `fusion_cco`

### 2.1. Tabela `movimentacoes_rodoviarias`
Armazena todos os eventos de `Entrada` e `Saída` vindos da API do iPort (sem dados pessoais do motorista, em conformidade com a LGPD):
- **Chave Candidata (`UNIQUE KEY uk_ticket_tipo`):** `(ticket, tipo_movimentacao)` — garante que o reprocessamento do mesmo lote via `INSERT ... ON DUPLICATE KEY UPDATE` nunca duplique linhas e atualize automaticamente registros com `Status = 2 (Alterado)` ou `Status = 3 (Cancelado)`.
- **Principais Colunas:** `ticket`, `unidade` (`VM`, `COPISI`, `TIPA`), `tipo_movimentacao` (`Entrada`, `Saída`), `placa_veiculo`, `local_operacao` (`Box`), `data_movimentacao`, `peso_movimentado` (kg), `status` (`1 = Ativo`, `2 = Alterado`, `3 = Cancelado`), `data_status`, `referencia`, `observacao`.

### 2.2. Tabela `parametros_operacao`
Armazena as metas operacionais utilizadas no cálculo comparativo dos KPIs:
- `volume_manifestado_ton`: Volume planejado/autorizado em toneladas (padrão: `150.00 t`).
- `meta_prancha_ton_hora`: Prancha / meta de produtividade em toneladas por hora (padrão: `40.00 t/h`).
- `limite_atencao_min`: Minutos no giro para alerta de *Atenção* (`60 min`).
- `limite_critico_min`: Minutos no giro para alerta *Crítico* (`120 min`).
- `limite_sobrepeso_kg`: Limite em kg para alerta de *Sobrepeso* (`45000.00 kg`).

---

## 3. Views SQL Prontas para os Painéis do Grafana (Sprint 2)

A equipe de **Front/Grafana** pode usar estas consultas diretamente nos painéis do Grafana após conectar o Data Source MySQL ao banco `fusion_cco`:

### 3.1. Painel de KPIs Gerais, Prancha e Alerta de Volume (`vw_kpis_operacionais`)
```sql
SELECT * FROM vw_kpis_operacionais;
```
- **Retorna:** `veiculos_no_giro`, `veiculos_com_alerta`, `viagens_concluidas`, `volume_realizado_ton`, `volume_manifestado_ton`, `percentual_volume_manifestado`, `alerta_controle_volume` (*NORMAL / ATENÇÃO / CRÍTICO: VOLUME MANIFESTADO ATINGIDO*), `produtividade_ton_hora` e `meta_prancha_ton_hora`.

### 3.2. Tabela em Tempo Real de Veículos no Giro (`vw_veiculos_no_giro`)
```sql
SELECT
    placa_veiculo AS Placa,
    ticket AS Ticket,
    local_operacao AS Local,
    tempo_permanencia_min AS Tempo_Minutos,
    peso_entrada_kg AS Peso_Kg,
    nivel_alerta AS Status_Alerta
FROM vw_veiculos_no_giro
ORDER BY tempo_permanencia_min DESC;
```

### 3.3. Gráfico de Veículos e Volumes por Etapa/Box (`vw_movimentacao_por_local`)
```sql
SELECT
    local_operacao AS Local,
    veiculos_no_giro AS Veiculos_No_Giro,
    viagens_concluidas AS Viagens_Concluidas,
    volume_realizado_ton AS Volume_Ton
FROM vw_movimentacao_por_local;
```

### 3.4. Contagem de Viagens (Giros) por Placa (`vw_viagens_por_veiculo`)
```sql
SELECT
    placa_veiculo AS Placa,
    nome_transportadora AS Transportadora,
    viagens_concluidas AS Total_Giros,
    volume_realizado_ton AS Volume_Total_Ton,
    ultima_movimentacao AS Ultima_Movimentacao
FROM vw_viagens_por_veiculo;
```

---

## 4. Como Criar/Atualizar Tudo Automaticamente
Na pasta `backend/`, execute:
```bash
npm run db:setup
```
Esse comando executa na ordem: `schema.sql` → `views_kpis.sql` → `seed_teste.sql`.
