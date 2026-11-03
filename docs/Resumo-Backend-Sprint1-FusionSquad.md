# Relatório Geral da Sprint 1: Back-end, Banco de Dados, Dados, PO e QA

**Projeto:** Fusion Squad — Monitoramento Operacional do CCO (Desafio 02)  
**Referência Técnica:** COPI - API Integração de Movimentação Rodoviária - v1.0

---

## Visão Geral para o Mentor
Este documento consolida todas as entregas técnicas e documentais realizadas na **Sprint 1** do *Desafio 02 — Acompanhamento em tempo real do giro de veículos*. O Back-end em Node.js foi construído como uma ponte segura entre a API de homologação iPort (COPI), o banco de dados MySQL e o painel do Grafana.

---

## 1. Entregas Realizadas por Card da Sprint 1 (7 Cards Concluídos)

### ✅ 1.1. `[Back-end] Criar estrutura inicial do projeto Node.js` — Concluído
- **Arquitetura Modular:** Projeto organizado em camadas (`src/config`, `src/services`, `src/controllers`, `src/routes` e `tests/`) utilizando `express`, `cors`, `dotenv` e `mysql2`.
- **Segurança de Credenciais:** Configuração de `.gitignore` e `backend/.env.example` garantindo que nenhuma senha ou token (`backend/.env`) seja enviado ao GitHub.
- **Monitoramento Interno:** Rotas `GET /teste`, `GET /health` (status da aplicação) e `GET /health/db` (status da conexão MySQL) operacionais.

---

### ✅ 1.2. `[Back-end] Validar autenticação no ambiente de homologação iPort` — Concluído
- **Multi-Unidade e Cache:** Serviço [`backend/src/services/iportAuthService.js`](../backend/src/services/iportAuthService.js) implementado com suporte às 3 unidades (`VM`, `COPISI` e `TIPA`) e cache de token em memória até próximo da expiração.
- **Teste Real Executado:** Script de diagnóstico (`npm run test:auth`) executou chamadas reais para `https://hml-autenticacao.copiporto.com.br/identity/connect/token`.
- **Documentação do Fluxo:** Fluxo OAuth2/IdentityServer e registro de testes documentados em [`docs/fluxo-autenticacao-iport.md`](./fluxo-autenticacao-iport.md).

> **⚠️ Diagnóstico Técnico Registrado nos Testes de Homologação:**
> O servidor de homologação da COPI está acessível pela rede e respondeu às chamadas das 3 unidades (`VM`, `COPISI` e `TIPA`) com **`HTTP 400: invalid_client`**.
> Isso confirma que a conectividade funciona, mas o IdentityServer da COPI exige, além do `Username` e `Password` da empresa, o identificador **`client_id`** (e eventual `client_secret`/`scope`) contido no **"Manual de Solicitação de Token"** (citado na página 4 da documentação da API, pendente de envio pela COPI).

---

### ✅ 1.3. `[Back-end] Consumir API de Movimentação Rodoviária` — Concluído
- **Regras de Negócio da COPI:** O serviço [`backend/src/services/movimentacaoService.js`](../backend/src/services/movimentacaoService.js) valida o formato de data (`yyyy/MM/dd HH:mm:ss`), bloqueia consultas com janela superior a **48 horas** e aplica a regra de escopo por unidade (**Entrada Tipo 1** exclusiva para unidade **VM**; **Saída Tipo 2** para **VM, COPISI e TIPA**).
- **Proteção de Dados / LGPD:** Mascaramento automático de `NomeMotorista` e `NumeroDocumentoMotorista` (`***SANITIZADO***`). Exemplo oficial salvo em [`docs/exemplo-resposta-movimentacao-sanitizado.json`](./exemplo-resposta-movimentacao-sanitizado.json).
- **Extração de Campos-Chave:** Separação automática de `Ticket`, `PlacaVeiculo`, `Local`, `DataMovimentacao`, `PesoMovimentado` e `Status` (`1 = Ativo`, `2 = Alterado`, `3 = Cancelado`).

---

### ✅ 1.4. `[Banco] Preparar estrutura inicial do MySQL` — Concluído
- **Modelagem Baseada na API Real:** Script [`database/schema.sql`](../database/schema.sql) cria o banco `fusion_cco` e a tabela `movimentacoes_rodoviarias` com os campos reais da especificação v1.0 (sem armazenar dados pessoais do motorista).
- **Chave Candidata e Idempotência:** Constraint `UNIQUE KEY uk_ticket_tipo (ticket, tipo_movimentacao)` garantindo que o mesmo `Ticket` não duplique registros e permitindo atualizar registros Alterados (`Status = 2`) ou Cancelados (`Status = 3`) via `ON DUPLICATE KEY UPDATE`.
- **Teste de Inserção e Automação:** Script [`database/seed_teste.sql`](../database/seed_teste.sql), comando automatizado `npm run db:setup` e dicionário de dados em [`database/README.md`](../database/README.md).

---

### ✅ 1.5. `[Dados] Mapear campos da API e relação com o projeto` — Concluído
- **Mapeamento Completo:** Documento [`docs/mapa-campos-api-kpis.md`](./mapa-campos-api-kpis.md) detalha todos os 23 campos de `Movimentacao[]` e metadados, indicando o que deve ser persistido no MySQL e o que não deve aparecer no Grafana.
- **Relação com KPIs do MVP:** Mapeamento direto de como calcular *Veículos no Giro, Tempo de Permanência, Volumes (kg/t), Produtividade, Comparação com Prancha/Meta e Alertas*.

---

### ✅ 1.6. `[PO] Consolidar MVP confirmado e pendências técnicas` — Concluído
- **Visão Executiva e Fontes:** Documento [`docs/mvp-e-pendencias-tecnicas.md`](./mvp-e-pendencias-tecnicas.md) consolida os requisitos confirmados do MVP, as 3 interfaces mapeadas (`Movimentação Rodoviária`, `Transferência entre Boxes` e `Bateladas`) e a matriz do que depende de definição complementar da COPI.

---

### ✅ 1.7. `[QA] Preparar cenários de teste da integração` — Concluído
- **Matriz de Testes e Automação:** Documento [`docs/checklist-qa-integracao.md`](./checklist-qa-integracao.md) cobre todos os 8 cenários críticos (`CT-01` a `CT-08`: autenticação válida/inválida, resposta vazia, duplicidade de `Ticket`, `Status = 2` Alterado, `Status = 3` Cancelado, janela > 48h e sanitização LGPD).
- **10 Testes Automatizados Passando:** Suíte em [`backend/tests/health.test.js`](../backend/tests/health.test.js) executável via `npm test` com 100% de aprovação.

---

## 2. Mapa de Arquivos Entregues no Repositório

| Arquivo / Diretório | Descrição da Entrega |
| :--- | :--- |
| `backend/index.js` e `backend/src/app.js` | Ponto de entrada e configuração do servidor Express (CORS, JSON e rotas). |
| `backend/src/config/env.js` | Centralização das variáveis (`.env`), URLs de homologação da COPI e unidades. |
| `backend/src/config/database.js` | Pool de conexões MySQL2 e verificação de conectividade do banco. |
| `backend/src/services/iportAuthService.js` | Geração de Bearer Token por unidade (`VM`, `COPISI`, `TIPA`) e cache em memória. |
| `backend/src/services/movimentacaoService.js` | Validação de regras (48h, escopo VM), consulta à API, sanitização e KPIs. |
| `backend/src/controllers/` e `backend/src/routes/` | Controllers REST e rotas de Health Check, Autenticação e Movimentações. |
| `backend/scripts/testar-auth-iport.js` | Script de CLI (`npm run test:auth`) para testar credenciais na homologação. |
| `backend/scripts/setup-db.js` | Script de CLI (`npm run db:setup`) para criar banco, tabela e rodar seed. |
| `backend/tests/health.test.js` | Suíte com 10 testes automatizados (`npm test`) cobrindo os cenários de QA. |
| `database/schema.sql` e `database/seed_teste.sql` | Scripts SQL da tabela `movimentacoes_rodoviarias` e inserção manual de teste. |
| `database/README.md` | Dicionário de dados completo da tabela MySQL e instruções de execução. |
| `docs/fluxo-autenticacao-iport.md` | Documentação do fluxo de autenticação e diagnóstico do `invalid_client`. |
| `docs/exemplo-resposta-movimentacao-sanitizado.json` | Exemplo oficial de retorno JSON da API sem dados pessoais sensíveis. |
| `docs/mapa-campos-api-kpis.md` | Card `[Dados]`: Tabela `Campo → Significado → Uso → Relação com KPIs`. |
| `docs/mvp-e-pendencias-tecnicas.md` | Card `[PO]`: Requisitos do MVP, cobertura da API e pendências com a COPI. |
| `docs/checklist-qa-integracao.md` | Card `[QA]`: Matriz de cenários de teste (`CT-01` a `CT-08`) e checklist Sprint 2. |

---

## 3. Endpoints REST e Comandos para Validação

| Endpoint / Comando NPM | Como Funciona |
| :--- | :--- |
| `GET /teste` ou `GET /health` | Retorna `HTTP 200` confirmando que o servidor Node.js está ativo. |
| `GET /health/db` | Testa a conexão com o MySQL (retorna `200` conectado ou `503` desconectado). |
| `POST /api/auth/token` | Testa a obtenção de Token na COPI para uma unidade (`VM`, `COPISI` ou `TIPA`). |
| `POST /api/movimentacoes/entradas` | Consulta veículos que **entraram** no terminal (`Tipo 1` — Unidade `VM`). |
| `POST /api/movimentacoes/saidas` | Consulta veículos que **saíram** do terminal (`Tipo 2` — `VM`, `COPISI` ou `TIPA`). |
| `POST /api/movimentacoes/consulta` | Consulta geral informando `DataHoraInicial`, `DataHoraFinal`, `TipoMovimentacao` e `unidade`. |
| `npm test` | Executa os 10 testes automatizados de Back-end e QA no terminal. |
| `npm run test:auth` | Dispara o teste de autenticação real contra o servidor de homologação da COPI. |
| `npm run db:setup` | Cria o banco `fusion_cco`, a tabela e insere os registros de teste no MySQL. |
