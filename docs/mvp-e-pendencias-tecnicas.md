# Consolidação do MVP Confirmado e Pendências Técnicas — Sprint 1

Documento referente ao card **`[PO] Consolidar MVP confirmado e pendências técnicas`** da **Sprint 1**.  
**Responsável de Referência (PO):** Kherlysson R.

---

## 1. Requisitos Obrigatórios Confirmados para o MVP
Conforme alinhamento com a COPI e definição do *Desafio 02 — Acompanhamento em tempo real do giro de veículos*, o MVP deve contemplar:

1. **Interface Principal:** Painel visual construído no **Grafana** (desenvolvido em ambiente local/homologação da equipe antes de qualquer migração para a instância da EMAP).
2. **Arquitetura Integrada:** `API iPort (Homologação) → Back-end Node.js → Banco MySQL → Grafana`.
3. **Indicadores Obrigatórios (KPIs) Confirmados pela COPI (Pergunta 15 do Q&A):**
   - **Quantidade de veículos no giro:** Veículos em operação no terminal e contagem de viagens (giros) realizadas por cada placa (`PlacaVeiculo`).
   - **Produtividade (`t/h`):** Calculada no banco/back-end (já que a COPI confirmou na Pergunta 7 que não vem pronta na API) a partir do volume movimentado por hora.
   - **Comparação da produtividade real versus prancha/meta:** Desempenho atual em `t/h` comparado com a prancha operacional.
   - **Volume realizado em tempo real:** Soma contínua do `PesoMovimentado` (convertido para toneladas).
   - **Volume manifestado x Volume realizado:** Comparação contínua entre o volume planejado/autorizado (manifestado por lote/DI/BL/referência) e o volume já movimentado.
   - **Alertas e situações fora do esperado:**
     1. **Alerta Crítico de Volume:** Disparado automaticamente quando o `Volume Realizado >= Volume Manifestado` (para interromper a operação antes de movimentar carga acima do autorizado).
     2. **Alerta de Desempenho:** Quando a produtividade (`t/h`) estiver abaixo da prancha/meta.
     3. **Alerta de Sobrepeso / Tempo Excessivo no Giro.**
4. **Perfil de Uso do Painel (Pergunta 14 do Q&A):** O CCO utilizará o Grafana exclusivamente para **visualização, filtro e acompanhamento de alertas em tempo real** (sem necessidade de telas de cadastro ou edição manual pelo operador).

---

## 2. Fontes de Dados Já Identificadas (Ambiente de Homologação)
A COPI disponibilizou os seguintes endereços no ambiente de homologação do **iPort Solutions**:

| Fonte / Interface | Endpoint de Homologação | Status da Documentação | Escopo na Sprint 1 |
| :--- | :--- | :---: | :--- |
| **Autenticação (Token OAuth2)** | `https://hml-autenticacao.copiporto.com.br/identity/connect/token` | ⚠️ Parcial (Falta Manual de Token) | **Foco da Sprint 1** (Serviço implementado no Node.js). |
| **1. Movimentação Rodoviária** | `https://hml-api.copiporto.com.br/IntegracaoMovimentacaoRodoviaria` | ✅ Recebida (v1.0) | **Foco Principal da Sprint 1** (Entrada e Saída de veículos). |
| **2. Movimentação entre Boxes** | `https://hml-api.copiporto.com.br/IntegracaoTransferenciaBoxes` | ❌ Pendente | Mapeada no `.env` para evolução nas próximas sprints. |
| **3. Movimentação Bateladas** | `https://hml-api.copiporto.com.br/IntegracaoBateladas` | ❌ Pendente | Mapeada no `.env` para evolução nas próximas sprints. |

---

## 3. Matriz de Cobertura: O que a API iPort Fornece vs. O que Depende de Outra Fonte

| Requisito / Informação do MVP | Fornecido pela API de Movimentação Rodoviária? | Detalhamento / Dependência Externa |
| :--- | :---: | :--- |
| **Registro de Entrada de Veículos** | ✅ **Sim (Unidade VM)** | Disponível via `TipoMovimentacao = 1` (somente para a unidade `VM`, conforme pág. 3 da doc). |
| **Registro de Saída de Veículos** | ✅ **Sim (VM, COPISI, TIPA)** | Disponível via `TipoMovimentacao = 2` para as três unidades. |
| **Identificação de Placa e Ticket** | ✅ **Sim** | Campos `PlacaVeiculo` e `Ticket` presentes em todos os registros. |
| **Local Físico da Operação (Box)** | ✅ **Sim** | Campo `Local` (ex.: `Box 03`). |
| **Peso Movimentado (Volume)** | ✅ **Sim** | Campo `PesoMovimentado` (em kg). |
| **Data/Hora de Entrada e Saída** | ✅ **Sim** | Campo `DataMovimentacao` (`yyyy/MM/dd HH:mm:ss`). |
| **Controle de Alterados e Cancelados** | ✅ **Sim** | Campo `Status` (`1 = Ativo`, `2 = Alterado`, `3 = Cancelado`) e `DataStatus`. |
| **Etapas Intermediárias no Pátio** | ❌ **Depende de outra fonte** | A API Rodoviária traz apenas os eventos de Entrada e Saída. Etapas internas detalhadas (fila de pesagem, carregamento em andamento) dependem de outras fontes (TOS/SICOPI ou APIs de Boxes/Bateladas). |
| **Valor da Prancha / Meta** | ❌ **Depende de outra fonte** | A API não informa metas. O valor da prancha precisará ser parametrizado no banco MySQL a partir de definição da COPI. |
| **Limites de Tempo para Alertas (SLA)** | ❌ **Depende de definição** | Os limites em minutos para classificar um caminhão como *Normal*, *Atenção* ou *Crítico* devem ser confirmados com a operação do CCO/COPI. |

---

## 4. Pendências Técnicas e Bloqueios Atuais (Para Alinhamento com a COPI)

| # | Prioridade | Pendência / Bloqueio | Impacto | Ação Necessária |
| :---: | :---: | :--- | :--- | :--- |
| **1** | 🔴 **Alta** | **Falta do "Manual de Solicitação de Token" (`client_id` / `client_secret`)** | Ao testar as credenciais de `VM`, `COPISI` e `TIPA` no endpoint `/identity/connect/token`, o servidor retorna `HTTP 400: invalid_client`. | Solicitar à COPI o **Manual de Solicitação de Token** citado na pág. 4 da documentação da API (ou os parâmetros `client_id` / `client_secret` / `scope` do IdentityServer). |
| **2** | 🟡 **Média** | **Regra de Entrada Rodoviária para COPISI e TIPA** | A documentação informa que Entrada rodoviária só existe para a unidade `VM`. | Confirmar com a COPI se o giro em tempo real do MVP será focado na unidade `VM` ou se existe outra fonte de entrada para `COPISI` e `TIPA`. |
| **3** | 🟡 **Média** | **Parâmetros de Prancha (Meta) e SLA de Alertas** | Necessário para configurar os painéis de Gauge/Comparação com Meta e cores de alerta no Grafana na Sprint 2. | Validar com a COPI os valores de referência (meta de toneladas/hora e tempo máximo esperado de giro no terminal). |
| **4** | 🟢 **Baixa** | **Documentação das APIs de Transferência entre Boxes e Bateladas** | URLs de homologação foram fornecidas, mas sem o PDF de especificação do payload. | Verificar com a COPI se essas duas APIs entrarão no escopo das próximas sprints e solicitar a documentação correspondente. |

