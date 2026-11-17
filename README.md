# Fusion Squad — Monitoramento Operacional do CCO (COPI / iPort)

## Sobre o Projeto
Solução de monitoramento operacional em tempo real desenvolvida para centralizar as movimentações rodoviárias do **iPort Solutions (COPI)**, consolidar indicadores no **MySQL** e disponibilizar painéis visuais e alertas no **Grafana** para o Centro de Controle Operacional (CCO).

---

## Arquitetura da Solução
```text
API iPort (Homologação COPI)  ──►  Back-end (Node.js / Express)  ──►  Banco MySQL 8.0  ──►  Grafana (Painel CCO)
```

- **Back-end:** Node.js + Express + CORS + Dotenv + MySQL2
- **Banco de Dados:** MySQL 8.0 (`fusion_cco` — Tabelas + 4 Views de KPIs)
- **Visualização:** Grafana
- **Testes Automatizados:** Node.js Test Runner nativo (`19 testes passando`)

---

## Indicadores Obrigatórios do MVP (Confirmados pela COPI)
1. **Quantidade de veículos no giro** (`vw_veiculos_no_giro`) e **contagem de viagens (giros) por placa** (`vw_viagens_por_veiculo`).
2. **Produtividade operacional (`t/h`)** calculada a partir do volume movimentado no tempo.
3. **Comparação da produtividade real versus prancha/meta (`t/h`)**.
4. **Volume realizado em tempo real (toneladas)** e agrupamento por `Local / Box` (`vw_movimentacao_por_local`).
5. **Volume Manifestado x Volume Realizado** com **alerta crítico automático** caso `Volume Realizado >= Volume Manifestado`.
6. **Alertas operacionais** (*Normal / Atenção / Crítico / Sobrepeso*).

---

## Como Executar o Projeto

### 1. Instalar dependências do Back-end
```bash
cd backend
npm install
```

### 2. Configurar variáveis de ambiente
Copie o arquivo `backend/.env.example` para `backend/.env` e preencha as credenciais do seu MySQL local e do ambiente de homologação iPort:
```bash
cp .env.example .env
```

### 3. Comandos Disponíveis (`backend/`)
| Comando | O que faz |
| :--- | :--- |
| `npm run dev` | Inicia o servidor em modo desenvolvimento (`http://localhost:3000`). |
| `npm start` | Inicia o servidor em modo produção. |
| `npm test` | Executa a suíte completa com **19 testes automatizados** (Sprints 1 e 2). |
| `npm run test:auth` | Testa a autenticação OAuth2 das unidades `VM`, `COPISI` e `TIPA` na homologação. |
| `npm run test:api` | Testa a geração do Token OAuth2 + chamada no endpoint de Movimentação Rodoviária. |
| `npm run db:setup` | Cria o banco `fusion_cco`, tabelas, as **4 Views de KPIs** e insere dados de teste. |
| `npm run demo:live` | Simula a operação em tempo real no MySQL para demonstração ao vivo no Grafana. |

---

## Endpoints REST do Back-end

| Método e Rota | Descrição | Sprint |
| :--- | :--- | :---: |
| `GET /teste` ou `GET /health` | Verifica se o servidor Node.js está no ar. | Sprint 1 |
| `GET /health/db` | Testa a conectividade com o banco de dados MySQL. | Sprint 1 |
| `POST /api/auth/token` | Solicita token de homologação iPort para uma unidade (`VM`, `COPISI`, `TIPA`). | Sprint 1 |
| `POST /api/movimentacoes/entradas` | Consulta entradas de veículos na API iPort (`Tipo 1` — Unidade `VM`). | Sprint 1 |
| `POST /api/movimentacoes/saidas` | Consulta saídas de veículos na API iPort (`Tipo 2` — `VM`, `COPISI`, `TIPA`). | Sprint 1 |
| `POST /api/movimentacoes/consulta` | Consulta customizada na API iPort (com trava de 48h e sanitização LGPD). | Sprint 1 |
| `POST /api/movimentacoes/sincronizar` | Sincroniza dados da API iPort (ou lote simulado de contingência) direto no MySQL. | Sprint 2 |
| `GET /api/movimentacoes` | Lista movimentações salvas no MySQL com filtros (`unidade`, `placa`, `status`). | Sprint 2 |
| `GET /api/movimentacoes/sync-logs` | Lista o histórico de execuções da rotina de sincronização. | Sprint 2 |
| `GET /api/kpis/resumo` | Retorna os **6 KPIs obrigatórios do MVP**, alertas ativos, veículos no giro e giros por placa. | Sprint 2 |

---

## Documentação Técnica (`docs/`, `database/` e `grafana/`)
- **Documentação Técnica Ativa:**
  - [Índice Geral da Documentação (`docs/README.md`)](./docs/README.md)
  - [Fluxo de Autenticação iPort (`OAuth2`)](./docs/fluxo-autenticacao-iport.md)
  - [Mapa de Campos da API e Fórmulas dos KPIs](./docs/mapa-campos-api-kpis.md)
  - [MVP Confirmado e Pendências Técnicas](./docs/mvp-e-pendencias-tecnicas.md)
  - [Checklist de Cenários de Teste (QA)](./docs/checklist-qa-integracao.md)
  - [Exemplo Oficial de Retorno Sanitizado (JSON)](./docs/exemplo-resposta-movimentacao-sanitizado.json)
  - [Documentação do Banco de Dados e Views](./database/README.md)
  - [Guia de Importação do Painel Grafana](./grafana/README.md)
- **Relatórios e Alinhamentos Executivos (PDF):**
  - [Checklist Final de Validação com a COPI (PDF)](./docs/Pendencias-Tecnicas-para-COPI-FusionSquad.pdf)
  - [Diagnóstico Geral do Desafio 02 v1.2 (PDF)](./docs/Diagnostico-Estado-Atual-Desafio02-FusionSquad.pdf)
  - [Planejamento da Sprint 3 (PDF)](./docs/Planejamento-Sprint3-FusionSquad.pdf)
  - [Relatório de Entregas da Sprint 2 (PDF)](./docs/Relatorio-Entregas-Sprint2-FusionSquad.pdf)
  - [Planejamento da Sprint 2 (PDF)](./docs/Planejamento-Sprint2-FusionSquad.pdf)
  - [Relatório Geral da Sprint 1 (PDF)](./docs/Resumo-Backend-Sprint1-FusionSquad.pdf)
