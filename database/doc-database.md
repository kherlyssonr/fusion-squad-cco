# Estrutura do Banco de Dados (MySQL 8.0) e Views SQL do Grafana

Documentação técnica da camada de banco de dados (`fusion_cco`), contemplando a tabela de movimentações rodoviárias, a tabela de parâmetros operacionais (**Norma EMAP Cap. 9**) e as **4 Views SQL** consumidas pelo dashboard do Grafana.

---

## 1. Arquivos SQL na Pasta `database/`

| Arquivo | Função |
| :--- | :--- |
| [`schema.sql`](./schema.sql) | Cria o banco `fusion_cco` e a tabela principal `movimentacoes_rodoviarias` com chave única composta `(ticket, tipo_movimentacao)` e índices de performance. |
| [`views_kpis.sql`](./views_kpis.sql) | Cria a tabela `parametros_operacao` (com referências da Norma EMAP Cap. 9) e as **4 Views SQL** com separação automática entre **Cais (Berços)** e **Armazém AZ (Boxes)**. |
| [`seed_teste.sql`](./seed_teste.sql) | Limpa registros antigos (`TRUNCATE`) e insere movimentações com horários relativos ao momento atual (`NOW()`), distribuídas entre `VM`, `COPISI` e `TIPA`, `Berços 99, 101, 102` e `AZ Boxes 01, 02`. |

---

## 2. Tabelas do Banco `fusion_cco`

### 2.1. Tabela `movimentacoes_rodoviarias`

Armazena os eventos de `Entrada` e `Saída` vindos da API do iPort (ou do simulador em tempo real), **sem dados pessoais de motoristas (conformidade LGPD)**:

- **Chave Única (`UNIQUE KEY uk_ticket_tipo`):** `(ticket, tipo_movimentacao)` — garante idempotência via `INSERT ... ON DUPLICATE KEY UPDATE`, evitando registros duplicados e atualizando automaticamente eventos com `Status = 2 (Alterado)` ou `Status = 3 (Cancelado)`.
- **Colunas Principais:** `ticket`, `unidade` (`VM`, `COPISI`, `TIPA`), `tipo_movimentacao` (`Entrada`, `Saída`), `placa_veiculo`, `local_operacao` (ex.: `Cais - Berço 101`, `AZ - Box 01`), `data_movimentacao`, `peso_movimentado` (kg), `status` (`1 = Ativo`, `2 = Alterado`, `3 = Cancelado`), `data_status`, `referencia` (código do navio/operação), `nome_transportadora`, `observacao`.

### 2.2. Tabela `parametros_operacao`

Armazena os parâmetros de referência e metas da **Norma EMAP (Capítulo 9)**:

| `referencia` | `descricao` | `volume_manifestado_ton` | `meta_prancha_ton_hora` | `limite_atencao_min` | `limite_critico_min` | `limite_sobrepeso_kg` |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `PADRAO` | Parâmetros Consolidados — CCO COPI (Escala Demo) | `150.00 t` | `40.00 t/h` | `60 min` | `120 min` | `45000.00 kg` |
| `EMAP-BERCO-99` | Norma EMAP Cap. 9 / Slide 4 — Berço 99 (Fertilizantes Direta 2T) | `4500.00 t` | `310.00 t/h` | `60 min` | `120 min` | `45000.00 kg` |
| `EMAP-BERCO-101` | Norma EMAP Cap. 9 / Slide 4 — Berço 101 (Carvão Esteira Mecanizada) | `6500.00 t` | `458.00 t/h` | `60 min` | `120 min` | `45000.00 kg` |
| `EMAP-BERCO-101-FERT` | Norma EMAP Cap. 9 / Slide 4 — Berço 101 (Fertilizantes Esteira Mecanizada) | `5000.00 t` | `390.00 t/h` | `60 min` | `120 min` | `45000.00 kg` |
| `EMAP-BERCO-101-UREIA` | Norma EMAP Cap. 9 / Slide 4 — Berço 101 (Ureia Esteira Mecanizada) | `4000.00 t` | `320.00 t/h` | `60 min` | `120 min` | `45000.00 kg` |
| `EMAP-BERCO-102` | Norma EMAP Cap. 9 / Slide 4 — Berço 102 (Trigo e Arroz Direta 2T) | `3000.00 t` | `280.00 t/h` | `60 min` | `120 min` | `45000.00 kg` |
| `EMAP-UREIA-DIRETA` | Norma EMAP Cap. 9 / Slides 4 e 6 — Descarga Direta Ureia/Nitrogenados (2T) | `3500.00 t` | `250.00 t/h` | `60 min` | `120 min` | `45000.00 kg` |
| `EMAP-EXPEDICAO` | Slide 5 COPI — Expedição Rodoviária Armazém Porto (Gate-in ao Gate-out ~30m) | `4200.00 t` | `250.00 t/h` | `30 min` | `60 min` | `45000.00 kg` |
| `EMAP-EXPEDICAO-UREIA` | Slides 5 e 6 COPI — Expedição Rodoviária Ureia (Reduzida por Higroscopicidade) | `3200.00 t` | `200.00 t/h` | `30 min` | `60 min` | `45000.00 kg` |

---

## 3. As 4 Views SQL Consumidas pelo Grafana

Todas as Views descartam automaticamente registros com `status = 3 (Cancelado)` e classificam o `ambiente_operacao` em **`Cais (Berços)`** ou **`Armazém / AZ (Boxes)`**:

1. **`vw_kpis_operacionais`:** Consolida os indicadores executivos (`veiculos_no_giro`, `veiculos_com_alerta`, `veiculos_com_sobrepeso`, `viagens_concluidas`, `volume_realizado_ton`, `volume_manifestado_ton`, `percentual_volume_manifestado`, `alerta_controle_volume`, `produtividade_ton_hora`, `meta_prancha_ton_hora`, `percentual_prancha`, `status_prancha`, `ultima_atualizacao`).
2. **`vw_veiculos_no_giro`:** Lista todos os caminhões atualmente em operação (com `Entrada` ativa e sem `Saída`), calculando `tempo_permanencia_min`, `ambiente_operacao` e `nivel_alerta` (`Normal`, `Atenção`, `Crítico`, `Crítico (Sobrepeso)`).
3. **`vw_movimentacao_por_local`:** Agrupa veículos no giro, viagens concluídas, volume (`t`), produtividade (`t/h`), meta de prancha e `% de desempenho` por **Berço do Cais** e **Box do Armazém AZ**, incluindo `unidade`, `ambiente_operacao` e `referencia`.
4. **`vw_viagens_por_veiculo`:** Contabiliza o total de entradas, giros concluídos e volume acumulado (`t`) por `placa_veiculo` e `nome_transportadora`.

---

## 4. Comandos de Banco e Simulação

A partir da raiz do projeto (ou dentro de `backend/` sem `--prefix backend`):

```bash
# Cria/reseta o banco fusion_cco, aplica as 4 Views e insere a massa inicial
npm run db:setup --prefix backend

# Inicia o simulador em tempo real (5 etapas operacionais) para demonstração no Grafana
npm run demo:live --prefix backend
```
