# Checklist de Cenários de Teste da Integração (QA) — Sprints 1 e 2

Documento referente aos cards de **QA e Validação de Integração e KPIs**.  
**Responsável de Referência (QA):** Lucas Daniel.  
**Objetivo:** Validar a comunicação, as regras de negócio, a persistência idempotente e o cálculo dos 6 KPIs obrigatórios (`API iPort → Node.js → MySQL → Grafana`).

---

## 1. Matriz de Cenários de Teste Automatizados (19 Testes Passando)

| ID | Cenário Exigido | Pré-condição / Entrada | Resultado Esperado (Back-end / Banco) | Cobertura Automatizada (`npm test`) |
| :--- | :--- | :--- | :--- | :---: |
| **CT-01** | **Autenticação Válida** | Credenciais válidas (`VM`, `COPISI` e `TIPA`) + `IPORT_BASIC_AUTH` e `scope=offline_access` no `.env`. | Endpoint `/identity/connect/token` retorna `HTTP 200` com `access_token` (`Bearer`). O serviço `iportAuthService` armazena o token em cache até próximo de expirar (`expires_in: 3600`). | ✅ Validado na HML (`npm run test:auth`) |
| **CT-02** | **Autenticação Inválida** | 1) Unidade inexistente (ex.: `INVALIDA`).<br>2) Credenciais vazias ou incorretas (`HTTP 400/401`). | O Back-end bloqueia a chamada ou captura o erro HTTP da COPI e retorna mensagem clara sem expor senhas nem derrubar o servidor. | ✅ Sim |
| **CT-03** | **Resposta Vazia (`Movimentacao: []`)** | Consulta em período válido (<= 48h) sem movimentações no terminal (`CodigoMensagemRetorno: 1`, `Movimentacao: []`). | O Back-end processa sem erro, retorna `sucesso: true`, `totalRegistros: 0`, `movimentacoes: []` e `resumoCamposChave: []`. | ✅ Sim |
| **CT-04** | **Idempotência (`Ticket` repetido)** | A mesma movimentação (`Ticket: "MOV-2026-00001"`, `TipoMovimentacao: "Entrada"`) é recebida em duas consultas consecutivas. | A constraint `UNIQUE KEY uk_ticket_tipo (ticket, tipo_movimentacao)` e o comando `ON DUPLICATE KEY UPDATE` impedem registros duplicados no MySQL. | ✅ Sim |
| **CT-05** | **Registro Alterado (`Status = 2`)** | A API retorna um registro já existente porém com `Status: 2` e novos dados (ex.: `PesoMovimentado` ou `Local` corrigido). | O sistema identifica `statusCodigo: 2` (`Alterado`) e atualiza o registro existente no MySQL mantendo o mesmo `Ticket`. | ✅ Sim |
| **CT-06** | **Registro Cancelado (`Status = 3`)** | A API retorna um registro com `Status: 3` (`Cancelado`). | O sistema atualiza o status no MySQL para `3` e ignora automaticamente o registro nos cálculos de veículos no giro, viagens e volume realizado. | ✅ Sim |
| **CT-07** | **Trava de 48h e Escopo por Unidade** | 1) Datas fora do formato `yyyy/MM/dd HH:mm:ss` ou invertidas.<br>2) Janela > **48 horas**.<br>3) Consulta de `Entrada (1)` para unidade diferente de `VM`. | O validador `validarParametrosConsulta` rejeita a requisição imediatamente (`HTTP 400`) com mensagem explicativa antes de chamar a API externa. | ✅ Sim |
| **CT-08** | **Sanitização de Dados Sensíveis (LGPD)** | Registro retornado pela API contendo `NomeMotorista` e `NumeroDocumentoMotorista` (CPF/CNH). | A função `sanitizarRegistroMovimentacao` mascara os campos na resposta JSON e o repositório descarta esses dados antes de gravar no MySQL. | ✅ Sim |
| **CT-09** | **Cálculo de Giro e Múltiplas Viagens por Placa** | Mesmo caminhão (`PlacaVeiculo`) realiza mais de uma viagem (diferentes `Tickets`) no período. | O sistema contabiliza cada viagem concluída por placa e remove imediatamente o veículo da lista de giro assim que sua `Saída` é registrada. | ✅ Sim |
| **CT-10** | **Alerta Crítico de Volume Manifestado x Realizado** | Soma do `PesoMovimentado` das saídas atinge ou ultrapassa `volume_manifestado_ton`. | O serviço `kpiService` e a View `vw_kpis_operacionais` disparam imediatamente `CRÍTICO: VOLUME MANIFESTADO ATINGIDO/ULTRAPASSADO`. | ✅ Sim |

---

## 2. Checklist de Validação Ponta a Ponta

- [x] **1. Teste de Token por Escopo (`npm run test:auth`):**
  - [x] Gerar token real para `VM`, `COPISI` e `TIPA` na homologação da COPI (`HTTP 200 OK` nas 3 unidades).
  - [x] Confirmar bloqueio de consulta de `Entrada (Tipo 1)` para `COPISI` e `TIPA`.
- [x] **2. Teste de Limites da Janela Temporal:**
  - [x] Janela de até 48 horas permitida; acima de 48 horas bloqueada com erro `HTTP 400`.
- [x] **3. Teste de Persistência e Idempotência no MySQL (`fusion_cco`):**
  - [x] Inserir lote de movimentações e reprocessar sem gerar duplicidade.
  - [x] Validar atualização de `Status = 2 (Alterado)` e exclusão lógica de `Status = 3 (Cancelado)` nos KPIs.
- [x] **4. Conferência no Grafana:**
  - [x] Dashboard conectado ao MySQL (`fusion_cco`) exibindo os 8 painéis com dados relativos às últimas 6 horas.
- [ ] **5. Teste de Consulta na API Real (`/IntegracaoMovimentacaoRodoviaria`):**
  - [ ] Executar `npm run test:api` assim que a COPI publicar o DNS do domínio `hml-api.copiporto.com.br`.

---

## 3. Como Executar os Testes Automatizados no Terminal
Todos os 19 testes automatizados (cobrindo Sprint 1 e Sprint 2) estão em [`backend/tests/health.test.js`](../backend/tests/health.test.js) e [`backend/tests/sprint2.test.js`](../backend/tests/sprint2.test.js).

```bash
npm test --prefix backend
```
