# Mapa de Campos da API e Relação com os KPIs

Documento referente ao card **`[Dados] Mapear campos da API e relação com o projeto`**, atualizado com as regras do Q&A da COPI e a referência de Prancha da **Norma EMAP (Cap. 9)**.  
**Responsável de Referência (Dados):** Sibelly.  
**Fonte analisada:** *COPI - API Integração de Movimentação Rodoviária - v1.0* (Páginas 5, 6 e 7) e *Documento do Desafio 02 (v1.2)*.

---

## 1. Mapeamento Completo: `Campo → Significado → Uso no Projeto`

### 1.1. Metadados do Retorno da API
| Campo na API | Tipo | Significado Oficial | Persistir no MySQL? | Exibir no Grafana? | Uso no Projeto |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `CodigoMensagemRetorno` | `short` | Código de retorno da integração (`1 = Sucesso`, `2 = Falha`) | Sim (`logs_sincronizacao`) | Não | Validar no Back-end se a consulta foi bem-sucedida antes de processar a lista. |
| `MensagemRetorno` | `string` | Mensagem descritiva do retorno da integração | Sim (`logs_sincronizacao`) | Não | Diagnóstico de erros e auditoria de sincronização no Back-end. |

### 1.2. Campos da Lista `Movimentacao[]`
| Campo na API | Tipo | Significado Oficial | Persistir no MySQL? | Exibir no Grafana? | Uso no Projeto / Relação com KPIs |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **`Ticket`** | `String` | Identificador único da movimentação no iPort | **Sim (UK)** | **Sim** | **Chave única composta** no MySQL (`ticket` + `tipo_movimentacao`) para conciliar Entrada/Saída e evitar duplicidade. |
| **`TipoMovimentacao`** | `String` | Tipo da movimentação (`Entrada` ou `Saída`) | **Sim (UK)** | **Sim** | Define se o veículo iniciou (`Entrada`) ou concluiu (`Saída`) o giro no terminal. |
| **`PlacaVeiculo`** | `String` | Placa do veículo | **Sim** | **Sim** | **Principal identificador do veículo.** Base para o KPI de *Veículos no Giro*, tempo de permanência e contagem de viagens por placa. |
| **`Local`** | `String` | Identificação do local físico da operação (ex.: `Box 03`) | **Sim** | **Sim** | Agrupamento de veículos, produtividade e volumes por local/operação no painel do CCO. |
| **`DataMovimentacao`** | `String` | Data e hora da movimentação (`yyyy/MM/dd HH:mm:ss`) | **Sim** | **Sim** | Cálculo do **tempo de permanência (giro)** (`DataSaída - DataEntrada`), produtividade por hora (`t/h`) e alertas de atraso. |
| **`PesoMovimentado`** | `Decimal` | Peso movimentado na operação (em **kg**) | **Sim** | **Sim** | Cálculo dos KPIs de **Volume Movimentado** (kg / toneladas), **Produtividade** (`t/h`) e **Sobrepeso**. |
| **`Status`** | `Short` | Situação do registro (`1 = Ativo`, `2 = Alterado`, `3 = Cancelado`) | **Sim** | **Sim** | Filtrar apenas registros válidos (`1` e `2`) nos indicadores e descartar cancelados (`3`). |
| **`DataStatus`** | `String` | Data e hora da criação ou correção do registro | **Sim** | Não | Auditoria no banco de dados para saber quando uma alteração (`Status = 2`) ou cancelamento (`Status = 3`) ocorreu. |
| `CnpjEmpresa` | `String` | CNPJ da empresa operadora | Sim | Não | Identificação cadastral da unidade operadora no banco. |
| `NomeEmpresa` | `String` | Razão Social da empresa operadora | Sim | Opcional | Filtro por unidade/empresa (`VM`, `COPISI`, `TIPA`). |
| `TipoDocumentoMotorista` | `String` | Tipo do documento do motorista (ex.: `CNH`) | **Não** | **Não** | **Descartado/Sanitizado (LGPD):** Dado pessoal irrelevante para os KPIs operacionais do CCO. |
| `NumeroDocumentoMotorista` | `String` | Número do documento do motorista | **Não** | **Não** | **Descartado/Sanitizado (LGPD):** Dado pessoal sensível mascarado no Back-end. |
| `NomeMotorista` | `String` | Nome completo do motorista | **Não** | **Não** | **Descartado/Sanitizado (LGPD):** Dado pessoal sensível mascarado no Back-end. |
| `CnpjTransportadora` | `String` | CNPJ da transportadora | Sim | Não | Registro auxiliar no banco para análises cadastrais. |
| `NomeTransportadora` | `String` | Razão Social da transportadora | Sim | Sim | Exibido nas tabelas operacionais do Grafana para identificar a transportadora responsável pelo veículo. |
| `CnpjCliente` | `String` | CNPJ do cliente da carga | Sim | Não | Registro auxiliar no banco. |
| `NomeCliente` | `String` | Razão Social do cliente da carga | Sim | Opcional | Filtro secundário de operação por cliente. |
| `Referencia` | `String` | Referência do processo interno do iPort | Sim | Opcional | Rastreabilidade da operação/navio com a tabela `parametros_operacao`. |
| `TipoDocumentoLote` | `String` | Tipo do documento do lote (ex.: `DI`, `BL`) | Sim | Não | Dado aduaneiro/documental mantido no banco. |
| `NumeroDocumentoLote` | `String` | Número do documento do lote | Sim | Não | Dado aduaneiro/documental mantido no banco. |
| `TipoDocumentoAgendamento` | `String` | Tipo do documento adicional de agendamento | Sim | Não | Dado complementar de agendamento. |
| `NumeroDocumentoAgendamento` | `String` | Número do documento adicional de agendamento | Sim | Não | Dado complementar de agendamento. |
| `Observacao` | `String` | Informações complementares (ex.: Pedido MIC, Proteus) | Sim | Sim | Exibido na tabela de veículos no giro para contextualizar alertas ou anomalias. |

---

## 2. Separação: O que NÃO deve aparecer no Grafana (Conformidade LGPD)
Conforme o alerta de segurança da **Página 1 do Documento do Desafio 02 (v1.2)** e a **LGPD**, os seguintes campos **jamais** vão para o painel visual:
1. **Dados Pessoais do Motorista (`NomeMotorista`, `TipoDocumentoMotorista`, `NumeroDocumentoMotorista`):** Mascarados imediatamente no Back-end e excluídos da modelagem do MySQL.
2. **Documentos Fiscais/Aduaneiros (`CnpjEmpresa`, `CnpjTransportadora`, `CnpjCliente`, `TipoDocumentoLote`, `NumeroDocumentoLote`, `TipoDocumentoAgendamento`, `NumeroDocumentoAgendamento`):** Mantidos apenas no banco para rastreabilidade, mantendo o painel do CCO limpo e focado em tomada de decisão rápida.

---

## 3. Relação dos Campos com os 6 KPIs Obrigatórios do MVP

| KPI Confirmado do MVP | Campos da API Utilizados | Regra de Cálculo no MySQL / Back-end | Fonte Complementar (`parametros_operacao`) |
| :--- | :--- | :--- | :--- |
| **1. Veículos no Giro (Tempo Real)** | `Ticket`, `PlacaVeiculo`, `TipoMovimentacao`, `DataMovimentacao`, `Status` | Veículos com `Entrada` (`Status` 1 ou 2) que ainda **não** possuem `Saída` válida para o mesmo `Ticket`. | — |
| **2. Contagem de Viagens (Giros) por Placa** | `PlacaVeiculo`, `Ticket`, `TipoMovimentacao`, `PesoMovimentado` | `COUNT(DISTINCT ticket)` de saídas concluídas agrupado por `PlacaVeiculo` (`vw_viagens_por_veiculo`). | — |
| **3.Volume Realizado vs. Volume Manifestado** | `PesoMovimentado` (Saídas), `Referencia` | Soma contínua de `PesoMovimentado / 1000` (em toneladas) comparada ao volume autorizado. Dispara **alerta crítico automático** quando `Realizado >= Manifestado`. | Coluna `volume_manifestado_ton` na tabela `parametros_operacao`. |
| **4. Produtividade Operacional (`t/h`)** | `PesoMovimentado`, `DataMovimentacao` | Toneladas movimentadas divididas pelas horas de operação (`vw_kpis_operacionais` e `kpiService.js`). | — |
| **5. Desempenho vs. Prancha (`%` e Status)** | `PesoMovimentado`, `DataMovimentacao`, `Local` | `(Produtividade Real / Prancha Meta) * 100`. Classifica como `Na meta (>= 100%)` ou `Abaixo (< 100%)`. | Coluna `meta_prancha_ton_hora` baseada na **Norma EMAP, Cap. 9** (ex.: `300 t/h` a `458 t/h`). |
| **6. Alertas Operacionais (Volume, Prancha, Sobrepeso e Giro)** | `PlacaVeiculo`, `Local`, `DataMovimentacao`, `PesoMovimentado`, `Status` | 1) `Realizado >= Manifestado`;<br>2) `Produtividade < Prancha`;<br>3) `PesoMovimentado > limite_sobrepeso_kg`;<br>4) Tempo de permanência `>= limite_atencao_min` / `limite_critico_min`. | Colunas `limite_sobrepeso_kg`, `limite_atencao_min` e `limite_critico_min`. |
