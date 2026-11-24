# Mapa de Campos da API, Proteção LGPD e Fórmulas dos KPIs

Mapeamento técnico dos campos retornados pela API **`IntegracaoMovimentacaoRodoviaria` (v1.0)** da COPI/iPort, regras de descarte de dados pessoais (**LGPD**) e fórmulas utilizadas nas **4 Views SQL** e no serviço de indicadores do Back-end.

---

## 1. Mapeamento dos Campos da API (`Movimentacao[]`)

### 1.1. Metadados do Envelope de Retorno

| Campo na API | Tipo | Significado Oficial | Uso no Sistema |
| :--- | :--- | :--- | :--- |
| `CodigoMensagemRetorno` | `short` | Código de retorno da integração (`1 = Sucesso`, `2 = Falha`) | Validado pelo Back-end antes de processar os registros. |
| `MensagemRetorno` | `string` | Mensagem descritiva do retorno da integração | Registrado nos logs de sincronização para diagnóstico e auditoria. |

### 1.2. Campos de Cada Registro de Movimentação

| Campo na API | Tipo | Significado Oficial | Persistido no MySQL? | Exibido no Grafana? | Papel nos Indicadores e Views |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **`Ticket`** | `String` | Identificador único da movimentação no iPort | **Sim (`UK`)** | **Sim** | Compõe a chave única `(ticket, tipo_movimentacao)` para conciliar Entrada e Saída da mesma viagem sem duplicidade. |
| **`TipoMovimentacao`** | `String` | Tipo da operação (`Entrada` ou `Saída`) | **Sim (`UK`)** | Não (implícito) | Define se o veículo entrou no giro (`Entrada` sem `Saída`) ou se concluiu a viagem (`Saída`). |
| **`PlacaVeiculo`** | `String` | Placa do caminhão | **Sim** | **Sim** | Identificador principal na tabela de **Veículos no Giro** e no agrupamento de **Viagens (Giros) por Placa**. |
| **`Local`** | `String` | Local físico da operação (ex.: `Cais - Berço 101`, `AZ - Box 01`) | **Sim** | **Sim** | Classifica automaticamente o **`ambiente_operacao`** (`Cais (Berços)` vs. `Armazém / AZ (Boxes)`) e alimenta o filtro `Berço / Box`. |
| **`DataMovimentacao`** | `String` | Data e hora do registro (`yyyy/MM/dd HH:mm:ss`) | **Sim** | **Sim** | Convertido para `DATETIME`; base para o cálculo do **Tempo no Giro (`min`)** e da **Produtividade (`t/h`)**. |
| **`PesoMovimentado`** | `Decimal` | Peso registrado na balança (em **kg**) | **Sim** | **Sim** | Base para o **Volume Realizado (`t`)**, **Produtividade (`t/h`)** e detecção de **Sobrepeso (`> 45.000 kg`)**. |
| **`Status`** | `Short` | Situação do registro (`1 = Ativo`, `2 = Alterado`, `3 = Cancelado`) | **Sim** | Não (filtrado) | Registros `1` e `2` entram nos cálculos; registros `3 (Cancelado)` são ignorados automaticamente pelas Views SQL. |
| **`DataStatus`** | `String` | Data/hora da criação ou alteração do status | **Sim** | Não | Controle de atualização de registros alterados (`Status = 2`) ou cancelados (`Status = 3`). |
| **`Referencia`** | `String` | Código de referência da operação/navio no iPort | **Sim** | **Sim** | Alimenta o filtro superior **`Operação / Navio`** (ex.: `NAVIO-101-CARVAO`, `EXP-AZ-PORTO`) e vincula metas na tabela `parametros_operacao`. |
| **`NomeTransportadora`** | `String` | Razão Social da transportadora | **Sim** | **Sim** | Exibido na tabela de **Viagens (Giros) e Volume por Placa**. |
| **`Observacao`** | `String` | Informações complementares registradas no ticket | **Sim** | **Sim** | Exibido na coluna **Observação Operacional** da tabela de veículos no giro para contextualizar alertas. |
| `CnpjEmpresa` / `NomeEmpresa` | `String` | Dados cadastrais da unidade operadora | Sim | Sim (`unidade`) | Identifica o **Terminal (`VM`, `COPISI`, `TIPA`)** exibido com selo colorido e filtro próprio no topo do Grafana. |
| `CnpjTransportadora` / `CnpjCliente` / `NomeCliente` | `String` | Dados cadastrais da transportadora e do cliente | Sim | Não | Mantidos no banco para rastreabilidade operacional. |
| `TipoDocumentoLote` / `NumeroDocumentoLote` | `String` | Documento aduaneiro/lote (`DI`, `BL`) | Sim | Não | Mantidos no banco para auditoria de lote. |
| `TipoDocumentoMotorista` / `NumeroDocumentoMotorista` / `NomeMotorista` | `String` | Nome e CNH/CPF do motorista | **Não** | **Não** | **Descartados e mascarados no Back-end (LGPD).** |

---

## 2. Conformidade com a LGPD (Proteção de Dados Pessoais)

Em conformidade com a **Lei Geral de Proteção de Dados (LGPD)** e com a diretriz de segurança do **Desafio 02 (v1.2)**:

1. **Sanitização imediata no Back-end (`movimentacaoService.js`):** Os campos `NomeMotorista`, `TipoDocumentoMotorista` e `NumeroDocumentoMotorista` são mascarados (`***SANITIZADO***`) assim que o payload é recebido.
2. **Exclusão na camada de persistência (`movimentacaoRepository.js` e `schema.sql`):** A tabela `movimentacoes_rodoviarias` não possui colunas para nome ou CPF/CNH de motoristas, garantindo que nenhum dado pessoal seja armazenado no MySQL ou exposto no Grafana.

---

## 3. Fórmulas dos Indicadores e Classificação Automática nas Views SQL

| Indicador / Regra | Fórmula / Lógica Implementada em `database/views_kpis.sql` | Classificação da Regra |
| :--- | :--- | :--- |
| **Classificação de Ambiente (`Cais` vs. `Armazém AZ`)** | `CASE WHEN local_operacao LIKE '%Berço%' OR local_operacao LIKE '%Cais%' THEN 'Cais (Berços)' ELSE 'Armazém / AZ (Boxes)' END` | **Regra Oficial** *(Alinhamento COPI / Desafio 02)* |
| **1. Veículos no Giro (`vw_veiculos_no_giro`)** | Registros com `tipo_movimentacao = 'Entrada'` e `status IN (1, 2)` sem registro correspondente de `'Saída'` válido para o mesmo `ticket`. | **Regra Oficial** |
| **2. Tempo de Permanência no Giro (`min`)** | `TIMESTAMPDIFF(MINUTE, data_entrada, GREATEST(NOW(), data_entrada))` | **Fórmula Oficial** |
| **3. Indicador Circular de Status do Veículo (`●`) e Etapa Oficial (`etapa_fluxo`)** | • `peso_movimentado > 45000` → **`● Crítico (Sobrepeso)`**<br>• **No Cais (`Slide 2 COPI`):** `tempo >= 120 min` → **`● Crítico`** \| `tempo >= 60 min` → **`● Atenção`** \| `< 60 min` → **`● Normal`**<br>• **No Armazém AZ (`Slide 5 COPI`):** `tempo >= 60 min` → **`● Crítico`** \| `tempo >= 30 min` → **`● Atenção`** \| `< 30 min` → **`● Normal`** | **SLAs Oficiais COPI (Slides 2 e 5)** *(Limite de sobrepeso `45 t` configurável em `parametros_operacao`)* |
| **4. Volume Realizado (`t`)** | `ROUND(SUM(CASE WHEN tipo_movimentacao = 'Saída' THEN peso_movimentado ELSE 0 END) / 1000, 2)` | **Fórmula Oficial** *(Q&A #15)* |
| **5. Controle de Volume (`Realizado x Manifestado`)** | • `Realizado >= Manifestado (100%)` → **`CRÍTICO: VOLUME MANIFESTADO ATINGIDO/ULTRAPASSADO`**<br>• `Realizado >= 90% do Manifestado` → **`ATENÇÃO: VOLUME PRÓXIMO DO MANIFESTADO (>= 90%)`**<br>• `< 90%` → **`NORMAL`** | **Regra Oficial (Q&A #15 & Art. 10.8 Norma EMAP)** |
| **6. Produtividade (`t/h`) e `% da Prancha`** | • `Produtividade (t/h) = Volume Realizado (t) / GREATEST(Horas de Operação, 1.0)`<br>• `% Desempenho = (Produtividade Real / Meta Prancha) * 100` (Garantia mínima `>= 70%` conforme **Art. 7.4 da Norma EMAP 2026**) | **Fórmula Oficial** *(Norma EMAP Cap. 7 e Cap. 9 / Slides 4 a 6 COPI)* |
