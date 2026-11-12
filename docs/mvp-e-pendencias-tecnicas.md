# Consolidação do MVP Confirmado e Pendências Técnicas

Documento referente ao card **`[PO] Consolidar MVP confirmado e pendências técnicas`**, atualizado em **12/11/2026** com as respostas do Q&A da COPI, o Manual de Solicitação de Token e a revisão do Documento do Desafio 02 (v1.2).  
**Responsável de Referência (PO):** Kherlysson R.

---

## 1. Requisitos Obrigatórios Confirmados para o MVP
Conforme alinhamento com a COPI e definição do *Desafio 02 — Acompanhamento em tempo real do giro de veículos*, o MVP contempla:

1. **Interface Principal:** Painel visual construído no **Grafana** (desenvolvido em ambiente local/homologação da equipe antes de eventual migração para a instância da EMAP).
2. **Arquitetura Integrada:** `API iPort (Homologação COPI) → Back-end Node.js → Banco MySQL 8.0 → Grafana`.
3. **Indicadores Obrigatórios (KPIs) Confirmados pela COPI (Pergunta 15 do Q&A e Figura A4 do Doc v1.2):**
   - **Quantidade de veículos no giro:** Veículos em operação no terminal (por local/berço e expedição) e contagem de viagens (giros) realizadas por cada placa (`PlacaVeiculo`).
   - **Produtividade (`t/h`):** Calculada no banco/back-end (conforme Pergunta 7 do Q&A) a partir do volume movimentado por hora.
   - **Comparação da produtividade real versus prancha/meta (`%` de Desempenho):** Desempenho atual em `t/h` dividido pela prancha de referência (**Norma EMAP, Cap. 9**), exibindo status visual `Na meta (>= 100%)` ou `Abaixo (< 100%)`.
   - **Volume realizado em tempo real:** Soma contínua do `PesoMovimentado` (convertido para toneladas), separado por local/operação.
   - **Volume manifestado x Volume realizado:** Comparação contínua entre o volume planejado/autorizado (manifestado por lote/DI/BL/referência) e o volume já movimentado.
   - **Alertas e situações fora do esperado:**
     1. **Alerta Crítico de Volume:** Disparado automaticamente quando o `Volume Realizado >= Volume Manifestado` (para interromper a operação antes de movimentar carga acima do autorizado).
     2. **Alerta de Desempenho:** Quando a produtividade (`t/h`) estiver abaixo da prancha/meta.
     3. **Alerta de Sobrepeso e Tempo Excessivo no Giro.**
4. **Perfil de Uso do Painel (Pergunta 14 do Q&A):** O CCO utilizará o Grafana exclusivamente para **visualização, filtro e acompanhamento de alertas em tempo real** (sem necessidade de telas de cadastro ou edição manual pelo operador).

---

## 2. Fontes de Dados e Status de Homologação (Atualizado em 12/11/2026)

| Fonte / Interface | Endpoint de Homologação | Status da Documentação | Status Técnico Atual |
| :--- | :--- | :---: | :--- |
| **Autenticação (Token OAuth2)** | `https://hml-autenticacao.copiporto.com.br/identity/connect/token` | ✅ Recebida (*Manual de Token*) | ✅ **100% Operacional (`HTTP 200 OK` nas 3 unidades: `VM`, `COPISI` e `TIPA`)** |
| **1. Movimentação Rodoviária** | `https://hml-api.copiporto.com.br/IntegracaoMovimentacaoRodoviaria` | ✅ Recebida (v1.0) | ⚠️ **Código pronto**, aguardando publicação do domínio `hml-api.copiporto.com.br` no DNS pela COPI (`ENOTFOUND`). |
| **2. Movimentação entre Boxes** | `https://hml-api.copiporto.com.br/IntegracaoTransferenciaBoxes` | ❌ Pendente | Mapeada no `.env` para evolução caso entre no escopo. |
| **3. Movimentação Bateladas** | `https://hml-api.copiporto.com.br/IntegracaoBateladas` | ❌ Pendente | Mapeada no `.env` para evolução caso entre no escopo. |

---

## 3. Matriz de Cobertura: O que a API iPort Fornece vs. O que Depende de Outra Fonte

| Requisito / Informação do MVP | Fornecido pela API de Movimentação Rodoviária? | Detalhamento / Solução Adotada |
| :--- | :---: | :--- |
| **Registro de Entrada de Veículos** | ✅ **Sim (Unidade VM)** | Disponível via `TipoMovimentacao = 1` (somente para a unidade `VM`, conforme pág. 3 da doc). |
| **Registro de Saída de Veículos** | ✅ **Sim (VM, COPISI, TIPA)** | Disponível via `TipoMovimentacao = 2` para as três unidades. |
| **Identificação de Placa e Ticket** | ✅ **Sim** | Campos `PlacaVeiculo` e `Ticket` presentes em todos os registros. |
| **Local Físico da Operação (Box)** | ✅ **Sim** | Campo `Local` (ex.: `Box 01`, `Box 02`, `Box 03`). |
| **Peso Movimentado (Volume)** | ✅ **Sim** | Campo `PesoMovimentado` (em kg). |
| **Data/Hora de Entrada e Saída** | ✅ **Sim** | Campo `DataMovimentacao` (`yyyy/MM/dd HH:mm:ss`). |
| **Controle de Alterados e Cancelados** | ✅ **Sim** | Campo `Status` (`1 = Ativo`, `2 = Alterado`, `3 = Cancelado`) e `DataStatus`. |
| **Valor da Prancha / Meta (`t/h`)** | ❌ **Parametrizado no MySQL** | Baseado na **Norma EMAP, Cap. 9** (conforme rodapé da Figura A4 do Doc v1.2) e armazenado na tabela `parametros_operacao`. |
| **Volume Manifestado (`t`)** | ❌ **Parametrizado no MySQL** | Armazenado na tabela `parametros_operacao` para comparação automática com o Volume Realizado. |
| **Limites de SLA e Sobrepeso** | ❌ **Parametrizado no MySQL** | Configurados em `parametros_operacao` (`limite_atencao_min`, `limite_critico_min`, `limite_sobrepeso_kg`). |

---

## 4. Pendências Atuais para Alinhamento Final com a COPI

| # | Prioridade | Pendência / Ponto de Alinhamento | Status / Ação na Reunião com a COPI |
| :---: | :---: | :--- | :--- |
| **1** | 🟢 **Resolvido** | **Autenticação OAuth2 (`VM`, `COPISI`, `TIPA`)** | ✅ **Concluído em 11/11/2026** após recebimento do Manual de Solicitação de Token (`Basic Header` + `scope=offline_access`). |
| **2** | 🔴 **Alta** | **Endereço DNS da API de Dados (`hml-api.copiporto.com.br`) e Período de Teste** | O domínio `hml-api.copiporto.com.br` retorna `ENOTFOUND`. Confirmar com a COPI a URL/IP ativo de homologação e qual janela de 48h possui dados cadastrados para teste. |
| **3** | 🟡 **Média** | **Critério Exato de Sobrepeso (Toneladas) e SLA de Giro (Minutos)** | Validar com o CCO se os limites parametrizados no banco (`45 t` para sobrepeso e `60 min / 120 min` para atenção/crítico no giro) batem com a regra operacional da COPI. |
| **4** | 🟡 **Média** | **Fluxo de Entrada Rodoviária para `COPISI` e `TIPA`** | Confirmar se na apresentação final o giro completo (Entrada → Saída) será demonstrado na unidade `VM` ou se os veículos dão entrada pela `VM` e saem por `COPISI`/`TIPA`. |
