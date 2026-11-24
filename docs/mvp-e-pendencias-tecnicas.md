# Consolidação do MVP e Matriz de Cobertura Técnica

Resumo executivo dos requisitos implementados no MVP do **Desafio 02 — Acompanhamento em tempo real do giro de veículos (COPI / iPort Solutions)**, matriz de cobertura de dados e status dos pontos de validação final com a COPI.

---

## 1. Escopo Consolidado do MVP

1. **Arquitetura Integrada:** `API iPort (Homologação COPI) → Back-end Node.js / Express → Banco MySQL 8.0 (fusion_cco) → Dashboard Grafana (CCO)`.
2. **Separação Operacional Completa (Cais vs. Armazém AZ e Terminais):**
   - Filtro e monitoramento integrado das três unidades da COPI (**`VM`**, **`COPISI`** e **`TIPA`**).
   - Separação automática entre operações de **Cais (`Berços 99, 101 e 102`)** e operações de **Armazém (`AZ - Boxes 01 e 02`)**, além de filtro por **Operação / Navio (`Referencia`)**.
3. **Os 6 Indicadores Obrigatórios Confirmados pela COPI (Q&A #15 e Documento v1.2):**
   - **Veículos no giro em tempo real** (`vw_veiculos_no_giro`) e **contagem de viagens (giros) por placa** (`vw_viagens_por_veiculo`).
   - **Produtividade operacional (`t/h`)** geral e por Berço/Box.
   - **Comparação da Produtividade Real vs. Meta de Prancha (`%` de Desempenho e Status `Na meta` / `Abaixo`)**, utilizando as referências da **Norma EMAP (Capítulo 9)**.
   - **Volume realizado em tempo real (`t`)** geral, por placa e por Berço/Box (`vw_movimentacao_por_local`).
   - **Controle de Volume (`Realizado x Manifestado`)**, com alerta preventivo em `90%` e **alerta crítico automático** ao atingir ou ultrapassar `100%` do volume manifestado.
   - **Monitoramento visual de alertas com indicadores circulares (`●`)**: `● Normal` (Verde), `● Atenção` (Amarelo), `● Crítico` (Vermelho) e `● Crítico (Sobrepeso)` (Vermelho Escuro), acompanhados de **quadro de legenda operacional** no rodapé do próprio painel e do **[Manual de Utilização do Dashboard](./MANUAL_DASHBOARD.md)**.

---

## 2. Status Técnico das Fontes de Dados

| Fonte / Interface | Endpoint / Recurso | Status Atual |
| :--- | :--- | :--- |
| **Autenticação OAuth2 (`IdentityServer`)** | `https://hml-autenticacao.copiporto.com.br/identity/connect/token` | **100% Operacional (`HTTP 200 OK` validado nas 3 unidades: `VM`, `COPISI` e `TIPA`)** |
| **API de Movimentação Rodoviária** | `https://hml-api.copiporto.com.br/IntegracaoMovimentacaoRodoviaria` | **Integração pronta no Back-end**, aguardando publicação do domínio `hml-api.copiporto.com.br` no DNS pela TI da COPI (`ENOTFOUND`). |
| **Simulador em Tempo Real (`demo:live`)** | `npm run demo:live --prefix backend` | **100% Operacional** — atualiza o MySQL em tempo real em 5 etapas para demonstração ao vivo no Grafana sem depender da rede externa. |
| **APIs de Boxes e Bateladas (Evolução)** | `/IntegracaoTransferenciaBoxes` e `/IntegracaoBateladas` | Mapeadas nas variáveis de ambiente (`backend/.env.example`) para expansão futura pós-MVP. |

---

## 3. Matriz de Cobertura: API iPort vs. Tabela `parametros_operacao` (MySQL)

| Informação / Regra de Negócio | Origem no Sistema | Classificação (Oficial vs. Provisório) |
| :--- | :--- | :--- |
| **Tickets de Entrada (`Tipo 1`) e Saída (`Tipo 2`)** | API `IntegracaoMovimentacaoRodoviaria` (`Ticket`, `TipoMovimentacao`) | **Oficial** *(Manual da API v1.0)* |
| **Placa, Local (Berço/Box), Data/Hora e Peso (`kg`)** | API `IntegracaoMovimentacaoRodoviaria` (`PlacaVeiculo`, `Local`, `DataMovimentacao`, `PesoMovimentado`) | **Oficial** *(Manual da API v1.0)* |
| **Tratamento de Alterados (`2`) e Cancelados (`3`)** | API `IntegracaoMovimentacaoRodoviaria` (`Status`, `DataStatus`) | **Oficial** *(Idempotência no MySQL e descarte de cancelados nas Views)* |
| **Metas de Prancha do Porto (`t/h`)** | Tabela `parametros_operacao` (`310 t/h` Berço 99, `458 t/h` Berço 101, `280 t/h` Berço 102, `300 t/h` Expedição AZ) | **Oficial** *(Norma EMAP, Capítulo 9 — Anexo do Desafio 02)* |
| **Meta de Prancha e Manifesto da Massa de Demonstração** | Tabela `parametros_operacao` (`40 t/h` geral, `15 t/h` por local e `150 t` de manifesto) | **Critério Provisório do MVP** *(Ajustado à escala da massa de demonstração)* |
| **Limites de Tempo no Giro (`60 min` e `120 min`)** | Views SQL e Tabela `parametros_operacao` (`limite_atencao_min = 60`, `limite_critico_min = 120`) | **Critério Provisório do MVP** *(Enviado para confirmação da COPI)* |
| **Limite de Sobrepeso na Balança (`45.000 kg`)** | Views SQL e Tabela `parametros_operacao` (`limite_sobrepeso_kg = 45000`) | **Critério Provisório do MVP** *(Enviado para confirmação da COPI)* |

---

## 4. Documento de Validação Final Enviado à COPI

Todas as confirmações finais (liberação do DNS de `hml-api.copiporto.com.br`, janela de datas de teste e validação dos critérios provisórios de tempo e sobrepeso) estão consolidadas no documento objetivo de 1 página enviado à COPI:

- **[Checklist Final de Validação do MVP com a COPI (PDF)](./Pendencias-Tecnicas-para-COPI-FusionSquad.pdf)**
