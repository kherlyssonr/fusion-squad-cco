# FUSION SQUAD — SPRINT 2
**Integração Ponta a Ponta, Persistência MySQL e Primeiros Painéis Reais do MVP**  
*Desafio 02 — Acompanhamento em tempo real do giro de veículos*

| Item | Definição |
| :--- | :--- |
| **Sprint Goal** | Conectar o fluxo completo (`API iPort → Node.js → MySQL → Grafana`), persistindo as movimentações sem duplicidade, tratando registros alterados/cancelados e exibindo os primeiros indicadores reais do MVP no Grafana. |
| **Duração sugerida** | 1 semana |
| **Foco principal** | Persistência MySQL + Rotina Sync + Views KPIs + Painel Grafana Conectado |
| **Resultado esperado** | Banco MySQL alimentado automaticamente pelo Node.js e dashboard do Grafana lendo dados direto do MySQL. |

---

## 1. Contexto da Sprint 2
Na **Sprint 1**, concluímos toda a base técnica e documental: arquitetura Node.js em camadas, serviço de autenticação OAuth2 por unidade (`VM`, `COPISI` e `TIPA`), consumo e validação da API de Movimentação Rodoviária (trava de 48h e sanitização LGPD), banco MySQL (`fusion_cco`) modelado com os campos reais, mapeamento de KPIs, checklist de QA e capacitação no Grafana.

### O que entra como prioridade nesta Sprint 2:
- Juntar as pontas da arquitetura: `API iPort → Node.js → MySQL → Grafana`.
- Salvar automaticamente as movimentações no MySQL tratando `Ticket` duplicado, `Status = 2 (Alterado)` e `Status = 3 (Cancelado)`.
- Criar *Views SQL* e endpoints de indicadores (*Veículos no Giro, Produtividade, Volumes por Box e Alertas*).
- Conectar o Grafana diretamente ao MySQL (`fusion_cco`) e substituir os dados estáticos pelas consultas do banco.
- Garantir contingência (carga simulada realista no MySQL) caso a COPI ainda esteja enviando o `client_id` do token.

---

## 2. Distribuição por Área na Sprint 2

| Área | Responsável(is) | Foco Principal na Sprint 2 |
| :--- | :--- | :--- |
| **Back-end** | Tallison, Natan, Paulo Adriel | Persistência no MySQL (*upsert* por `Ticket`), rota de sincronização e API de KPIs. |
| **Dados / Banco** | Sibelly + Back-end | *Views SQL* para cálculo de Giro, Produtividade, Volumes e regras de Alerta. |
| **Front / Grafana** | João Victor, Ana Clara, Oscar Jr. | Conectar Grafana ao MySQL e montar os painéis principais do MVP. |
| **QA** | Lucas Daniel | Testar idempotência no banco, atualização de `Status` (`2` e `3`) e fidelidade dos KPIs. |
| **PO** | Kherlysson R. | Alinhar com a COPI o envio do `client_id` (*Manual de Token*) e metas de Prancha/SLA. |
| **Scrum Master** | Oscar Jr. | Acompanhar andamento dos cards no Trello, dependências entre Back/Banco/Front e prazos. |

---

## 3. Cards Selecionados para a Sprint 2 (Prontos para o Trello)

### 🟦 Card 1: `[Back-end] Persistir movimentações da API iPort no MySQL`
- **Responsável sugerido:** Tallison, Natan e Paulo Adriel
- **O que é para fazer?** Criar a camada de repositório/persistência em Node.js para salvar a lista de movimentações (`Entrada` e `Saída`) na tabela `movimentacoes_rodoviarias` do MySQL, tratando duplicidades e atualizações de status.
- **Critérios de aceite:**
  - [ ] Converter `DataMovimentacao` e `DataStatus` do formato da API (`yyyy/MM/dd HH:mm:ss`) para `DATETIME` do MySQL (`yyyy-MM-dd HH:mm:ss`).
  - [ ] Implementar gravação com `INSERT ... ON DUPLICATE KEY UPDATE` usando a chave única `(ticket, tipo_movimentacao)`.
  - [ ] Garantir que o reprocessamento do mesmo lote não duplique registros no banco.
  - [ ] Atualizar corretamente registros que retornarem com `Status = 2 (Alterado)` ou `Status = 3 (Cancelado)`.
  - [ ] Retornar contadores claros da operação (total recebido, novos inseridos, atualizados).
- *Observação:* Nunca persistir `NomeMotorista` ou `NumeroDocumentoMotorista` no MySQL (regra LGPD definida na Sprint 1).

---

### 🟦 Card 2: `[Back-end] Criar rota de Sincronização (Sync) e carga de homologação`
- **Responsável sugerido:** Back-end
- **O que é para fazer?** Criar o endpoint e serviço que consulta a API da COPI e grava automaticamente os resultados no MySQL, incluindo modo de contingência (seed dinâmico realista) enquanto o `client_id` da COPI estiver pendente.
- **Critérios de aceite:**
  - [ ] Criar rota `POST /api/movimentacoes/sincronizar` integrando busca na API + gravação no MySQL.
  - [ ] Permitir sincronização por unidade (`VM` para Entrada/Saída; `COPISI` e `TIPA` para Saída).
  - [ ] Incluir opção de carga simulada realista no banco para que o Front/Grafana possa desenvolver os painéis sem bloqueio.
  - [ ] Registrar log de execução (horário, unidade, quantidade sincronizada e status).

---

### 🟦 Card 3: `[Banco / Dados] Criar Views SQL e cálculos dos KPIs do MVP`
- **Responsável sugerido:** Sibelly + Back-end
- **O que é para fazer?** Criar *Views* e tabela de parâmetros operacionais no banco `fusion_cco` para calcular todos os indicadores obrigatórios confirmados pela COPI (incluindo `Produtividade t/h`, `Viagens por Placa` e `Volume Manifestado x Realizado`).
- **Critérios de aceite:**
  - [ ] Criar View `vw_veiculos_no_giro` e contagem de **viagens (giros) realizadas por cada `PlacaVeiculo`**.
  - [ ] Calcular **Produtividade (`t/h`)** no MySQL (já que a COPI confirmou nas Perguntas 7 e 8 que não vem pronta na API).
  - [ ] Criar controle de **Volume Manifestado x Volume Realizado** com flag de **Alerta Crítico** quando `Realizado >= Manifestado` (Pergunta 15).
  - [ ] Criar View `vw_movimentacao_por_local` (agrupamento de veículos e volume por `Box`/`Local`) e alertas de sobrepeso/tempo.
  - [ ] Garantir que registros com `Status = 3 (Cancelado)` sejam desconsiderados dos KPIs.

---

### 🟦 Card 4: `[Front/Grafana] Conectar Grafana ao MySQL e construir Painéis do MVP`
- **Responsável sugerido:** João Victor, Ana Clara e Oscar Jr.
- **O que é para fazer?** Configurar o Data Source MySQL no Grafana apontando para o banco `fusion_cco` e evoluir a mini demo para ler dados direto das tabelas/Views do banco.
- **Critérios de aceite:**
  - [ ] Configurar e testar conexão do Data Source MySQL no Grafana local.
  - [ ] Construir Card de **Veículos no Giro** e Card de **Alertas** lendo do banco MySQL.
  - [ ] Construir Gráfico de Barras de **Veículos e Volumes por Local (Box)**.
  - [ ] Construir **Gauge de Produtividade / Comparação com Meta (Prancha)**.
  - [ ] Construir **Tabela em tempo real** (`Placa`, `Ticket`, `Local`, `Tempo no Giro` e `Status` colorido: *Normal / Atenção / Crítico*).
  - [ ] Exportar o JSON do dashboard atualizado para a pasta `grafana/` do repositório.

---

### 🟦 Card 5: `[QA] Validar persistência, idempotência e regras de Status no MySQL`
- **Responsável sugerido:** Lucas Daniel
- **O que é para fazer?** Executar os cenários de teste (`CT-01` a `CT-08`) validando a gravação no banco e o reflexo correto nos indicadores.
- **Critérios de aceite:**
  - [ ] Validar que enviar o mesmo lote duas vezes não gera linhas duplicadas no MySQL.
  - [ ] Validar que ao registrar a `Saída` de um `Ticket`/`Placa`, o veículo sai imediatamente da View de *Veículos no Giro*.
  - [ ] Validar que ao atualizar um registro para `Status = 2 (Alterado)`, o novo peso/local reflete no banco.
  - [ ] Validar que ao atualizar um registro para `Status = 3 (Cancelado)`, ele deixa de somar nos KPIs.
  - [ ] Registrar evidências dos testes executados.

---

### 🟦 Card 6: `[PO] Acompanhar desbloqueio de Token (client_id) e parâmetros com a COPI`
- **Responsável sugerido:** Kherlysson R.
- **O que é para fazer?** Alinhar com o ponto focal da COPI as pendências externas mapeadas na Sprint 1 para destravar o consumo 100% real em homologação.
- **Critérios de aceite:**
  - [ ] Solicitar à COPI o **Manual de Solicitação de Token** (parâmetros `client_id` / `client_secret` do IdentityServer).
  - [ ] Confirmar com a COPI os valores de referência de **Prancha** (meta de produtividade) e tempos de **SLA** (*Atenção/Crítico*).
  - [ ] Confirmar regra de acompanhamento de Entrada para as unidades `COPISI` e `TIPA`.
  - [ ] Atualizar documentação do projeto assim que a COPI responder.

---

## 4. Sprint Review e Definition of Done da Sprint 2

| Área | Entrega Prática na Review | Critério de Pronto (DoD) |
| :--- | :--- | :--- |
| **Back-end** | Rota de sincronização gravando no MySQL. | Testes passando e *upsert* por `Ticket` funcionando. |
| **Banco / Dados** | Views SQL criadas e retornando os KPIs. | Cancelados (`Status = 3`) filtrados e giro calculado. |
| **Front / Grafana** | Dashboard do CCO lendo direto do MySQL. | 5 painéis do MVP funcionando com dados do banco. |
| **QA** | Relatório de testes de integração banco/API. | Cenários de duplicidade, alteração e cancelamento validados. |
| **PO / SM** | Status das respostas da COPI e Trello em dia. | Bloqueios externos acompanhados e documentados. |

