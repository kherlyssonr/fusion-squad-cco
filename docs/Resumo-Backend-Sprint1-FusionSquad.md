# Relatório de Entregas: Back-end e Banco de Dados — Sprint 1

**Projeto:** Fusion Squad — Monitoramento Operacional do CCO (Desafio 02)  
**Referência Técnica:** COPI - API Integração de Movimentação Rodoviária - v1.0

---

## Resumo Executivo
Todas as **4 entregas técnicas** previstas para a frente de **Back-end (Node.js)** e **Banco de Dados (MySQL)** na Sprint 1 foram implementadas, testadas e documentadas.

---

## 1. Status dos Cards da Sprint 1

### ✅ Card 1: `[Back-end] Criar estrutura inicial do projeto Node.js` — Concluído
- **Arquitetura em camadas:** Estrutura organizada em `src/config`, `src/services`, `src/controllers`, `src/routes` e `tests/` com `express`, `cors`, `dotenv` e `mysql2`.
- **Segurança de Credenciais:** Arquivos `.gitignore` e `backend/.env.example` configurados garantindo que o arquivo `backend/.env` nunca seja versionado no GitHub.
- **Health Checks:** Rotas `GET /teste`, `GET /health` (status do servidor) e `GET /health/db` (status da conexão MySQL) operacionais.

---

### ✅ Card 2: `[Back-end] Validar autenticação no ambiente de homologação iPort` — Concluído (com Diagnóstico Técnico)
- **Implementação:** Serviço [`backend/src/services/iportAuthService.js`](../backend/src/services/iportAuthService.js) criado com suporte às 3 unidades (`VM`, `COPISI` e `TIPA`) e cache de token em memória.
- **Teste Real Executado:** Script automatizado (`npm run test:auth`) executou chamadas reais para `https://hml-autenticacao.copiporto.com.br/identity/connect/token`.
- **Documentação do Fluxo:** Registrado em [`docs/fluxo-autenticacao-iport.md`](./fluxo-autenticacao-iport.md).

> **⚠️ Diagnóstico Técnico Registrado para o Mentor / PO:**
> O servidor de homologação da COPI está acessível via rede e respondeu às requisições das 3 unidades (`VM`, `COPISI` e `TIPA`) com **`HTTP 400: invalid_client`**.
> Isso ocorre porque o IdentityServer da COPI exige, além do `Username` e `Password` da empresa, o parâmetro OAuth2 **`client_id`** (e eventual `client_secret`/`scope`) descrito no **"Manual de Solicitação de Token"** (citado na página 4 da documentação da API, mas ainda não enviado pela COPI).

---

### ✅ Card 3: `[Back-end] Consumir API de Movimentação Rodoviária` — Concluído
- **Regras de Negócio da COPI:** Serviço [`backend/src/services/movimentacaoService.js`](../backend/src/services/movimentacaoService.js) valida o formato de data (`yyyy/MM/dd HH:mm:ss`), aplica a **trava de janela máxima de 48 horas** e valida o escopo por unidade (**Entrada Tipo 1** exclusiva para a unidade **VM**; **Saída Tipo 2** disponível para **VM, COPISI e TIPA**).
- **Sanitização e LGPD:** Mascaramento automático de `NomeMotorista` e `NumeroDocumentoMotorista` (`***SANITIZADO***`). Exemplo oficial salvo em [`docs/exemplo-resposta-movimentacao-sanitizado.json`](./exemplo-resposta-movimentacao-sanitizado.json).
- **Extração de Campos-Chave:** Mapeamento automático dos 6 campos essenciais da Sprint 1: `Ticket`, `PlacaVeiculo`, `Local`, `DataMovimentacao`, `PesoMovimentado` e `Status` (`1 = Ativo`, `2 = Alterado`, `3 = Cancelado`).

---

### ✅ Card 4: `[Banco] Preparar estrutura inicial do MySQL` — Concluído
- **Modelagem Real:** Script [`database/schema.sql`](../database/schema.sql) cria o banco de desenvolvimento `fusion_cco` e a tabela `movimentacoes_rodoviarias` baseada nos campos reais da API v1.0.
- **Chave Única (`Ticket`):** Constraint `UNIQUE KEY uk_ticket_tipo (ticket, tipo_movimentacao)` garantindo unicidade e permitindo atualização automática (`ON DUPLICATE KEY UPDATE`) para registros alterados (`Status = 2`) ou cancelados (`Status = 3`).
- **Teste de Inserção e Documentação:** Script [`database/seed_teste.sql`](../database/seed_teste.sql), automação via `npm run db:setup` e dicionário de dados completo em [`database/README.md`](../database/README.md).

---

## 2. Estrutura de Pastas e Arquivos Criados

| Caminho do Arquivo | Função no Projeto |
| :--- | :--- |
| `backend/index.js` e `backend/src/app.js` | Inicialização do servidor Express, middlewares (JSON/CORS) e rotas. |
| `backend/src/config/env.js` | Centralização das variáveis de ambiente (`.env`), URLs da COPI e unidades. |
| `backend/src/config/database.js` | Pool de conexões MySQL2 e função de verificação de saúde do banco. |
| `backend/src/services/iportAuthService.js` | Autenticação OAuth2/IdentityServer por unidade (`VM`, `COPISI`, `TIPA`) e cache. |
| `backend/src/services/movimentacaoService.js` | Regras de negócio (48h, escopo VM), sanitização LGPD e extração de campos. |
| `backend/src/controllers/` | Controllers `healthController.js` e `movimentacaoController.js`. |
| `backend/src/routes/index.js` | Definição de todos os endpoints REST da aplicação. |
| `backend/scripts/testar-auth-iport.js` | Script de CLI (`npm run test:auth`) para testar credenciais na homologação. |
| `backend/scripts/setup-db.js` | Script de CLI (`npm run db:setup`) para criar banco, tabela e rodar seed. |
| `backend/tests/health.test.js` | Suíte com 8 testes automatizados (`npm test`) validando todas as regras. |
| `database/schema.sql` e `database/seed_teste.sql` | Scripts SQL de criação da tabela `movimentacoes_rodoviarias` e inserção manual. |
| `database/README.md` | Dicionário de dados completo relacionando colunas MySQL e campos da API. |
| `docs/fluxo-autenticacao-iport.md` | Documentação do fluxo de token e registro do diagnóstico `invalid_client`. |
| `docs/exemplo-resposta-movimentacao-sanitizado.json` | Exemplo oficial de retorno JSON da API sem dados sensíveis. |

---

## 3. Endpoints REST e Comandos Disponíveis

| Rota / Comando | Descrição |
| :--- | :--- |
| `GET /teste` ou `GET /health` | Verifica se o servidor Node.js está ativo e respondendo. |
| `GET /health/db` | Testa a conexão em tempo real com o banco de dados MySQL. |
| `POST /api/auth/token` | Solicita token de homologação para a unidade informada (`VM`, `COPISI`, `TIPA`). |
| `POST /api/movimentacoes/entradas` | Consulta veículos que **entraram** no terminal (`Tipo 1` — exclusivo unidade `VM`). |
| `POST /api/movimentacoes/saidas` | Consulta veículos que **saíram** do terminal (`Tipo 2` — `VM`, `COPISI` ou `TIPA`). |
| `POST /api/movimentacoes/consulta` | Consulta customizada informando período, `TipoMovimentacao` e `unidade`. |
| `npm test` | Executa os 8 testes unitários/integração nativos do Node.js. |
| `npm run test:auth` | Testa a autenticação de homologação da COPI para todas as unidades do `.env`. |
| `npm run db:setup` | Cria o banco `fusion_cco`, a tabela e insere os dados de teste no MySQL. |

