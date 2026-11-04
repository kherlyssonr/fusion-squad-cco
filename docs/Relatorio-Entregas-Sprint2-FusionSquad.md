# Relatório de Entregas da Sprint 2 — Back-end, Banco de Dados e QA

**Projeto:** Fusion Squad — Monitoramento Operacional do CCO (Desafio 02)  
**Foco da Sprint 2:** Integração Ponta a Ponta (`API iPort → Node.js → MySQL → Views/KPIs Grafana`)

---

## Resumo Executivo
Na **Sprint 2**, implementamos toda a camada de persistência no MySQL, a rotina de sincronização com modo de contingência, o cálculo dos **6 Indicadores Obrigatórios confirmados pela COPI no Q&A** (incluindo *Volume Manifestado x Volume Realizado* com alerta crítico automático e *Contagem de Viagens por Placa*) e as **4 Views SQL** prontas para o Grafana.

---

## 1. Entregas Concluídas na Sprint 2

### ✅ Card 1: `[Back-end] Persistir movimentações da API iPort no MySQL`
- **Arquivo:** [`backend/src/repositories/movimentacaoRepository.js`](../backend/src/repositories/movimentacaoRepository.js)
- **O que foi entregue:**
  - Conversão automática de datas do formato da API (`yyyy/MM/dd HH:mm:ss`) para `DATETIME` do MySQL (`yyyy-MM-dd HH:mm:ss`).
  - Gravação via `INSERT INTO movimentacoes_rodoviarias ... ON DUPLICATE KEY UPDATE` baseada na chave candidata `(ticket, tipo_movimentacao)`.
  - Idempotência garantida: reprocessar o mesmo lote não cria linhas duplicadas.
  - Tratamento automático de registros alterados (`Status = 2`) e cancelados (`Status = 3`).
  - Conformidade com LGPD: descarte de `NomeMotorista` e `NumeroDocumentoMotorista` antes da persistência.

---

### ✅ Card 2: `[Back-end] Criar rota de Sincronização (Sync) e carga de homologação`
- **Arquivos:** [`backend/src/services/syncService.js`](../backend/src/services/syncService.js) e [`backend/src/controllers/movimentacaoController.js`](../backend/src/controllers/movimentacaoController.js)
- **O que foi entregue:**
  - Rota `POST /api/movimentacoes/sincronizar`: consulta a API do iPort (ou aciona o lote simulado de contingência quando `modoSimulado: true`) e salva automaticamente no MySQL.
  - Lote de homologação realista com 10 movimentações cobrindo múltiplos giros da mesma placa (`ABC1D23`), veículos atualmente no giro em diferentes Boxes e tempos (*Normal, Atenção, Crítico/Sobrepeso*), registro alterado (`Status = 2`) e registro cancelado (`Status = 3`).
  - Rota `GET /api/movimentacoes`: lista movimentações salvas no MySQL com filtros.
  - Rota `GET /api/movimentacoes/sync-logs`: histórico de auditoria das sincronizações executadas.

---

### ✅ Card 3: `[Banco / Dados] Criar Views SQL e cálculos dos KPIs do MVP`
- **Arquivos:** [`database/views_kpis.sql`](../database/views_kpis.sql), [`backend/src/services/kpiService.js`](../backend/src/services/kpiService.js) e [`backend/src/controllers/kpiController.js`](../backend/src/controllers/kpiController.js)
- **O que foi entregue:**
  - Tabela `parametros_operacao` no MySQL para parametrizar *Volume Manifestado (t)*, *Prancha/Meta (t/h)*, tempos de SLA e limite de sobrepeso.
  - **4 Views SQL para o Grafana:**
    1. `vw_veiculos_no_giro`: veículos com Entrada ativa sem Saída + tempo de permanência + alerta (*Normal / Atenção / Crítico / Sobrepeso*).
    2. `vw_viagens_por_veiculo`: contagem de viagens (giros) e volume acumulado por `PlacaVeiculo` (conforme Pergunta 15 do Q&A da COPI).
    3. `vw_movimentacao_por_local`: veículos no giro, viagens concluídas e volume em toneladas por `Box`.
    4. `vw_kpis_operacionais`: consolidação dos 6 KPIs obrigatórios + alerta automático quando `Volume Realizado >= Volume Manifestado`.
  - Rota `GET /api/kpis/resumo`: entrega todos os KPIs, alertas ativos, veículos no giro, viagens por placa e resumo por Box via JSON.

---

### ✅ Card 5: `[QA] Validar persistência, idempotência e regras de Status no MySQL`
- **Arquivo:** [`backend/tests/sprint2.test.js`](../backend/tests/sprint2.test.js)
- **O que foi entregue:**
  - Suíte expandida para **19 testes automatizados** (`npm test`) com 100% de aprovação.
  - Validação automatizada de:
    - Idempotência no reprocessamento de lotes;
    - Atualização de `Status = 2 (Alterado)` e `Status = 3 (Cancelado)`;
    - Exclusão automática de registros cancelados (`Status = 3`) dos cálculos de KPIs;
    - Retirada imediata do veículo da lista de *Veículos no Giro* assim que sua `Saída` é registrada;
    - Disparo automático do alerta **`CRÍTICO: VOLUME MANIFESTADO ATINGIDO/ULTRAPASSADO`**.

