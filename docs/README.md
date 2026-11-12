# Documentação Técnica e Gerencial — Fusion Squad (Desafio 02)

Esta pasta centraliza toda a documentação técnica, mapeamento de dados, checklists de QA e relatórios executivos em PDF do projeto **Monitoramento Operacional em Tempo Real do Giro de Veículos (CCO — COPI / iPort)**.

---

## 1. Documentos Técnicos Ativos (Markdown / JSON)

| Arquivo | Área / Responsável | Descrição |
| :--- | :--- | :--- |
| **[fluxo-autenticacao-iport.md](./fluxo-autenticacao-iport.md)** | Back-end (`Tallison, Natan, Paulo Adriel`) | Especificação completa do fluxo OAuth2 (`Basic Header` + `grant_type=password` + `scope=offline_access`) conforme Manual de Solicitação de Token da iPort, com registro de validação (`HTTP 200 OK`) nas 3 unidades (`VM`, `COPISI` e `TIPA`). |
| **[mapa-campos-api-kpis.md](./mapa-campos-api-kpis.md)** | Análise de Dados (`Sibelly`) | Mapeamento campo a campo da API `IntegracaoMovimentacaoRodoviaria` (v1.0), regras de proteção à LGPD (ocultação de motoristas) e fórmulas dos 6 KPIs obrigatórios + Prancha (**Norma EMAP, Cap. 9**). |
| **[mvp-e-pendencias-tecnicas.md](./mvp-e-pendencias-tecnicas.md)** | Product Owner (`Kherlysson R.`) | Consolidação dos requisitos confirmados do MVP, matriz de cobertura da API vs. tabela de parâmetros e pontos finais de alinhamento com a COPI. |
| **[checklist-qa-integracao.md](./checklist-qa-integracao.md)** | QA / Testes (`Lucas Daniel`) | Matriz dos 10 cenários de teste (`CT-01` a `CT-10`) cobertos pelos **19 testes automatizados** (`npm test`) e checklist de validação ponta a ponta. |
| **[exemplo-resposta-movimentacao-sanitizado.json](./exemplo-resposta-movimentacao-sanitizado.json)** | Back-end / QA | Exemplo oficial de payload de resposta da API de Movimentação Rodoviária com dados pessoais de motoristas devidamente sanitizados (`***SANITIZADO***`). |

---

## 2. Relatórios Executivos e Planejamento de Sprints (PDF)

| Arquivo PDF | Finalidade |
| :--- | :--- |
| **[Planejamento-Sprint3-FusionSquad.pdf](./Planejamento-Sprint3-FusionSquad.pdf)** | **Planejamento da Sprint 3 (Reta Final — 12/11/2026):** Transforma as 4 melhorias seguras e 100% aditivas em cards detalhados por integrante (Dados/MySQL, Back-end, QA e Front/Grafana/PO). |
| **[Diagnostico-Estado-Atual-Desafio02-FusionSquad.pdf](./Diagnostico-Estado-Atual-Desafio02-FusionSquad.pdf)** | **Diagnóstico Geral Atualizado (12/11/2026):** Quadro comparativo entre o Documento do Desafio 02 (v1.2) e o estado atual do projeto, listando itens concluídos, pendências e lacunas de ajuste fino. |
| **[Pendencias-Tecnicas-para-COPI-FusionSquad.pdf](./Pendencias-Tecnicas-para-COPI-FusionSquad.pdf)** | **Pauta de Alinhamento com a COPI (Atualizado pós-Token):** Pontos técnicos e operacionais para a reunião de alinhamento com a COPI (liberação do DNS `hml-api.copiporto.com.br`, limites de sobrepeso/SLA e fluxo entre unidades). |
| **[Relatorio-Entregas-Sprint2-FusionSquad.pdf](./Relatorio-Entregas-Sprint2-FusionSquad.pdf)** | Relatório consolidado das entregas técnicas da Sprint 2 (Persistência MySQL, Sincronização, KPIs e Dashboard Grafana). |
| **[Planejamento-Sprint2-FusionSquad.pdf](./Planejamento-Sprint2-FusionSquad.pdf)** | Documento de planejamento e divisão de cards da Sprint 2 por área da equipe. |
| **[Resumo-Backend-Sprint1-FusionSquad.pdf](./Resumo-Backend-Sprint1-FusionSquad.pdf)** | Relatório histórico das entregas da Sprint 1 (Setup Node.js, regras de 48h, LGPD e estrutura base). |
