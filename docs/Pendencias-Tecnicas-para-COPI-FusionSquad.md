# Pendências Técnicas e Operacionais para Alinhamento com a COPI

- **Projeto:** Fusion Squad — Monitoramento Operacional do CCO (Desafio 02: Giro de Veículos em Tempo Real)
- **Destinatário:** Equipe Técnica e Operacional da COPI / iPort Solutions
- **Objetivo:** Solicitar definições técnicas de autenticação e parâmetros de regras de negócio para concluir a integração em homologação e calibrar os indicadores do painel em tempo real.

---

## Contexto Atual do Desenvolvimento

A equipe **Fusion Squad** já concluiu a arquitetura ponta a ponta do MVP (Back-end em Node.js, Banco de Dados MySQL 8.0 com Views analíticas e Dashboard no Grafana), contemplando:

1. **Validações da API v1.0 (`IntegracaoMovimentacaoRodoviaria`):** formato de data `"yyyy/MM/dd HH:mm:ss"`, trava da janela máxima de **48 horas**, escopo por unidade (`Entrada = 1` em `VM`; `Saída = 2` em `COPISI`, `VM` e `TIPA`), tratamento de `Status` (`1 = Ativo`, `2 = Alterado`, `3 = Cancelado`) e sanitização de dados pessoais de motoristas (LGPD).
2. **Cálculo dos 6 Indicadores Obrigatórios do CCO:** Veículos no Giro, Produtividade (`t/h`), Produtividade Real vs. Prancha, Volume Realizado (`t`), Volume Manifestado vs. Realizado (com alerta crítico automático quando `Realizado >= Manifestado`) e Alertas Operacionais + Contagem de Viagens por `PlacaVeiculo`.

Para destravarmos o consumo de dados reais da API de homologação e calibrarmos os parâmetros oficiais da operação da COPI, precisamos do apoio de vocês nos **5 pontos abaixo**:

---

## 1. [BLOQUEANTE — Prioridade Alta] Envio do "Manual de Solicitação de Token" (OAuth2)

- **Situação atual:** Realizamos os testes de conectividade no endpoint de homologação `https://hml-autenticacao.copiporto.com.br/identity/connect/token` utilizando os usuários e senhas fornecidos para as unidades `VM`, `COPISI` e `TIPA`. O servidor responde com `HTTP 400 Bad Request` e o erro `{"error": "invalid_client"}`.
- **Motivo:** Na página 4 da documentação *"API de Integração - Movimentação Rodoviária (Versão 1.0)"*, é citado que as instruções de geração do Bearer Token constam no documento ***"Manual de solicitação de token"***, o qual ainda não recebemos.
- **O que precisamos da COPI:**
  1. Envio do documento **"Manual de Solicitação de Token"**.
  2. Confirmação dos parâmetros exatos exigidos pelo IdentityServer4 no corpo/cabeçalho da requisição `POST /identity/connect/token`:
     - Qual é o `client_id` e o `client_secret` de homologação?
     - Qual é o `grant_type` utilizado (`password` associado aos usuários `api.vm` / `api.copisi` / `api.tipa`, ou `client_credentials`)?
     - Qual é o `scope` obrigatório exigido pela API?

---

## 2. [Prioridade Alta] Critério de Sobrepeso (Toneladas) e Origem do Volume Manifestado / Prancha

- **Situação atual:** O nosso banco de dados e o painel do Grafana já possuem suporte dinâmico a parâmetros operacionais (tabela `parametros_operacao`), mas hoje utilizam valores de referência provisórios.
- **Dúvida sobre Sobrepeso:** Pela legislação rodoviária (Resolução CONTRAN nº 882/2021 / DNIT), o limite de peso varia conforme a configuração de eixos do caminhão (ex.: `41,5 t` para 5 eixos, `48,5 t` a `53 t` para 6 eixos, `57 t` para bitrem 7 eixos). Como o payload da API retorna apenas o campo `PesoMovimentado` (em kg) e não informa a quantidade de eixos nem a tara separada:
  - **Qual é o valor em toneladas (ou kg) que o CCO da COPI considera como limite recomendável e a partir de quantas toneladas devemos disparar alerta de Sobrepeso?**
  - O campo `PesoMovimentado` retornado na saída (`TipoMovimentacao = 2`) refere-se ao **Peso Líquido** da carga ou ao **Peso Bruto Total (PBT)** medido na balança?
- **Dúvida sobre Volume Manifestado e Prancha (`t/h`):**
  - Como esses valores não vêm no JSON da API de Movimentação Rodoviária, **como o CCO define o Volume Manifestado (em toneladas) e a Meta de Prancha (`t/h`) de cada operação/navio?** Devemos manter uma tela/tabela de cadastro para o operador do CCO informar esses dois parâmetros no início do turno/operação?

---

## 3. [Prioridade Média] Conciliação de Entrada e Saída (`Ticket` vs. `PlacaVeiculo`) e Escopo das Unidades

- **Situação atual:** Conforme a documentação da API (página 4), a consulta de **Entrada (`TipoMovimentacao = 1`)** está disponível **apenas para a unidade `VM`**, enquanto a **Saída (`TipoMovimentacao = 2`)** está disponível para **`COPISI`, `VM` e `TIPA`**.
- **O que precisamos confirmar com a COPI:**
  1. Na unidade `VM`, o número do `Ticket` gerado na **Entrada (`1`)** é exatamente o mesmo número de `Ticket` registrado na **Saída (`2`)** daquela viagem, permitindo calcular o tempo exato de permanência vinculando pelo `Ticket`?
  2. Para as unidades **`COPISI`** e **`TIPA`** (onde a API não retorna `TipoMovimentacao = 1`), como o CCO monitora os veículos que estão dentro do pátio em giro? Existe previsão de liberar `TipoMovimentacao = 1` para `COPISI` e `TIPA`, ou o veículo sempre dá entrada pela unidade `VM` e sai por `COPISI`/`TIPA`?

---

## 4. [Prioridade Média] Tempos de SLA do Giro (Classificação de Criticidade no Painel)

- **Situação atual:** Configuramos no painel do CCO faixas visuais de tempo de permanência (Verde = Normal até 45 min; Amarelo = Atenção de 45 a 60 min; Vermelho = Crítico acima de 60 min).
- **O que precisamos confirmar com a COPI:**
  1. Quais são os **tempos oficiais (em minutos)** adotados pelo CCO da COPI para classificar o tempo de giro interno de um caminhão como **Normal (Verde)**, **Atenção (Amarelo)** e **Crítico / Gargalo (Vermelho)**?
  2. Esse tempo meta varia conforme o `Local` de descarga (ex.: Moegas, Armazéns, Píer) ou é único para todo o terminal?

---

## 5. [Prioridade Baixa / Próximas Sprints] APIs de Transferência entre Boxes e Bateladas

- **Situação atual:** Recebemos as URLs de homologação dos endpoints `/IntegracaoTransferenciaBoxes` e `/IntegracaoBateladas`, porém recebemos apenas o PDF de especificação da API de **Movimentação Rodoviária**.
- **O que precisamos confirmar com a COPI:**
  1. Para o escopo deste projeto (**Desafio 02 — Giro de Veículos**), utilizaremos apenas a API `/IntegracaoMovimentacaoRodoviaria`, ou o CCO deseja cruzar dados com Transferência entre Boxes e Bateladas nas próximas entregas?
  2. Caso façam parte do escopo, poderiam nos enviar a documentação técnica (payload de requisição e resposta) dessas duas APIs?

---

## Resumo Rápido das Solicitações

| # | Item Solicitado | Prioridade | Impacto no Projeto |
|---|---|---|---|
| **1** | Envio do **"Manual de Solicitação de Token"** (`client_id`, `client_secret`, `grant_type`, `scope`) | **Alta (Bloqueante)** | Destravar autenticação OAuth2 (`invalid_client`) para consumir dados reais da API |
| **2** | Limite de **Sobrepeso (toneladas)** na balança e regra de definição de **Volume Manifestado / Prancha (`t/h`)** | **Alta** | Calibrar os alertas de peso (questionamento do mentor) e a barra de progresso do manifesto |
| **3** | Vínculo de `Ticket` entre Entrada (`1`) e Saída (`2`) e fluxo de entrada para `COPISI` e `TIPA` | **Média** | Garantir precisão no cálculo de veículos no pátio em todas as 3 unidades |
| **4** | Tempos oficiais (em minutos) para alerta **Amarelo (Atenção)** e **Vermelho (Crítico)** no giro | **Média** | Ajustar os semáforos de SLA do dashboard no Grafana |
| **5** | Confirmação de escopo e PDF das APIs `/IntegracaoTransferenciaBoxes` e `/IntegracaoBateladas` | **Baixa** | Planejamento da Sprint 3 |

