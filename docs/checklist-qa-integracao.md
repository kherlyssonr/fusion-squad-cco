# Checklist de Cenários de Teste da Integração (QA) — Sprint 1

Documento referente ao card **`[QA] Preparar cenários de teste da integração`** da **Sprint 1**.  
**Responsável de Referência (QA):** Lucas Daniel.  
**Objetivo:** Validar a comunicação, as regras de negócio e a persistência da integração `API iPort → Node.js → MySQL`.

---

## 1. Matriz de Cenários de Teste (Critérios de Aceite da Sprint 1)

| ID | Cenário Exigido | Pré-condição / Entrada | Resultado Esperado (Back-end / Banco) | Cobertura Automatizada (`npm test`) |
| :--- | :--- | :--- | :--- | :---: |
| **CT-01** | **Autenticação Válida** | Credenciais válidas (`VM`, `COPISI` ou `TIPA`) + `client_id` configurado no `.env`. | Endpoint `/identity/connect/token` retorna `HTTP 200` com `access_token`. O serviço `iportAuthService` armazena o token em cache até próximo de expirar (`expires_in`). | ✅ Sim |
| **CT-02** | **Autenticação Inválida** | 1) Unidade inexistente (ex.: `INVALIDA`).<br>2) Credenciais vazias no `.env`.<br>3) Senha/client incorreto na API (`HTTP 400/401`). | O Back-end bloqueia a chamada ou captura o erro HTTP da COPI e retorna mensagem clara sem expor senhas nem derrubar o servidor. | ✅ Sim |
| **CT-03** | **Resposta Vazia (`Movimentacao: []`)** | Consulta em período válido (<= 48h) sem movimentações no terminal (`CodigoMensagemRetorno: 1`, `Movimentacao: []`). | O Back-end processa sem erro, retorna `sucesso: true`, `totalRegistros: 0`, `movimentacoes: []` e `resumoCamposChave: []`. Nenhuma falha ocorre no banco. | ✅ Sim |
| **CT-04** | **Registro Duplicado (`Ticket` repetido)** | A mesma movimentação (`Ticket: "MOV-2026-00001"`, `TipoMovimentacao: "Entrada"`) é recebida em duas consultas consecutivas. | Na camada de serviço/banco, a constraint `UNIQUE KEY uk_ticket_tipo (ticket, tipo_movimentacao)` e o comando `ON DUPLICATE KEY UPDATE` impedem registros duplicados no MySQL. | ✅ Sim |
| **CT-05** | **Registro Alterado (`Status = 2`)** | A API retorna um registro já existente porém com `Status: 2` e novos dados (ex.: `PesoMovimentado` ou `Local` corrigido) e nova `DataStatus`. | O sistema identifica `statusCodigo: 2` (`statusDescricao: "Alterado"`) e atualiza o registro existente no MySQL mantendo o mesmo `Ticket`. | ✅ Sim |
| **CT-06** | **Registro Cancelado (`Status = 3`)** | A API retorna um registro com `Status: 3` (`Cancelado`). | O sistema identifica `statusCodigo: 3` (`statusDescricao: "Cancelado"`), atualiza o status no MySQL para `3` e permite que as queries do Grafana filtrem apenas registros ativos/alterados (`status IN (1, 2)`). | ✅ Sim |
| **CT-07** | **Campos Ausentes ou Inválidos (e Regras de Negócio)** | 1) `DataHoraInicial` ou `DataHoraFinal` ausentes ou fora do formato `yyyy/MM/dd HH:mm:ss`.<br>2) `DataHoraFinal < DataHoraInicial`.<br>3) Janela > **48 horas**.<br>4) `TipoMovimentacao` diferente de `1` ou `2`.<br>5) Consulta de `Entrada (1)` para unidade diferente de `VM`. | O validador `validarParametrosConsulta` rejeita a requisição imediatamente (`HTTP 400`) com mensagem explicativa antes de onerar a API da COPI. | ✅ Sim |
| **CT-08** | **Sanitização de Dados Sensíveis (LGPD)** | Registro retornado pela API contendo `NomeMotorista` e `NumeroDocumentoMotorista` (CPF/CNH). | A função `sanitizarRegistroMovimentacao` substitui o documento por `***SANITIZADO***` e o nome por `MOTORISTA SANITIZADO`, e o banco MySQL não armazena essas colunas. | ✅ Sim |

---

## 2. Checklist de Validação para a Sprint 2 (Integração Ponta a Ponta)

Quando o `client_id` for liberado pela COPI e a persistência automática `API → MySQL → Grafana` for ativada na Sprint 2, o QA deverá executar este checklist:

- [ ] **1. Teste de Token por Escopo:**
  - [ ] Gerar token para `VM`, `COPISI` e `TIPA` via `npm run test:auth`.
  - [ ] Confirmar que o token de `COPISI` não acessa Entrada da `VM`.
- [ ] **2. Teste de Consulta de Entrada e Saída:**
  - [ ] Executar `POST /api/movimentacoes/entradas` (Unidade `VM`) com janela de 24h.
  - [ ] Executar `POST /api/movimentacoes/saidas` (Unidades `VM`, `COPISI` e `TIPA`) com janela de 24h.
- [ ] **3. Teste de Limites da Janela Temporal:**
  - [ ] Testar janela de exatas 48 horas (deve permitir).
  - [ ] Testar janela de 48 horas e 1 segundo (deve bloquear com erro 400).
- [ ] **4. Teste de Persistência e Idempotência no MySQL:**
  - [ ] Inserir lote de movimentações no banco `fusion_cco`.
  - [ ] Reprocessar o mesmo lote e verificar no MySQL (`SELECT COUNT(*)`) que **nenhuma** linha duplicada foi criada.
  - [ ] Simular alteração (`Status = 2`) e cancelamento (`Status = 3`) de um `Ticket` e verificar se a coluna `status` foi atualizada no banco.
- [ ] **5. Conferência no Grafana:**
  - [ ] Verificar se registros com `status = 3 (Cancelado)` não estão inflando o card de *Veículos no Giro*.

---

## 3. Como Executar os Testes Automatizados de QA no Back-end
Todos os cenários de validação de regras, resposta vazia, duplicidade, registro alterado (`Status = 2`), registro cancelado (`Status = 3`) e campos inválidos foram automatizados em [`backend/tests/health.test.js`](../backend/tests/health.test.js).

Para rodar a suíte completa:
```bash
cd backend
npm test
```

