# Mapa de Campos da API e Relação com os KPIs — Sprint 1

Documento referente ao card **`[Dados] Mapear campos da API e relação com o projeto`** da **Sprint 1**.  
**Fonte analisada:** *COPI - API Integração de Movimentação Rodoviária - v1.0* (Páginas 5, 6 e 7).

---

## 1. Mapeamento Completo: `Campo → Significado → Uso no Projeto`

### 1.1. Metadados do Retorno da API
| Campo na API | Tipo | Significado Oficial | Persistir no MySQL? | Exibir no Grafana? | Uso no Projeto |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `CodigoMensagemRetorno` | `short` | Código de retorno da integração (`1 = Sucesso`, `2 = Falha`) | Não (Log) | Não | Validar no Back-end se a consulta foi bem-sucedida antes de processar a lista. |
| `MensagemRetorno` | `string` | Mensagem descritiva do retorno da integração | Não (Log) | Não | Diagnóstico de erros e logs de sincronização no Back-end. |

### 1.2. Campos da Lista `Movimentacao[]`
| Campo na API | Tipo | Significado Oficial | Persistir no MySQL? | Exibir no Grafana? | Uso no Projeto / Relação com KPIs |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **`Ticket`** | `String` | Identificador único da movimentação no iPort | **Sim (UK)** | **Sim** | **Chave candidata** no MySQL (`ticket` + `tipo_movimentacao`) para conciliar Entrada/Saída e evitar duplicidade. |
| **`TipoMovimentacao`** | `String` | Tipo da movimentação (`Entrada` ou `Saída`) | **Sim (UK)** | **Sim** | Define se o veículo iniciou (`Entrada`) ou concluiu (`Saída`) o giro no terminal. |
| **`PlacaVeiculo`** | `String` | Placa do veículo | **Sim** | **Sim** | **Principal identificador do veículo.** Base para o KPI de *Veículos no Giro* e cálculo de tempo de permanência. |
| **`Local`** | `String` | Identificação do local físico da operação (ex.: `Box 03`) | **Sim** | **Sim** | Agrupamento de veículos e volumes por local/etapa operacional no painel do CCO. |
| **`DataMovimentacao`** | `String` | Data e hora da movimentação (`yyyy/MM/dd HH:mm:ss`) | **Sim** | **Sim** | Cálculo do **tempo de permanência (giro)** (`DataSaída - DataEntrada`), produtividade por hora e alertas de atraso. |
| **`PesoMovimentado`** | `Decimal` | Peso movimentado na operação (em **kg**) | **Sim** | **Sim** | Cálculo dos KPIs de **Volume Movimentado** (kg / toneladas) e **Produtividade** (t/h). |
| **`Status`** | `Short` | Situação do registro (`1 = Ativo`, `2 = Alterado`, `3 = Cancelado`) | **Sim** | **Sim** | Filtrar apenas registros válidos (`1` e `2`) nos indicadores e desconsiderar/destacar cancelados (`3`). |
| **`DataStatus`** | `String` | Data e hora da criação ou correção do registro | **Sim** | Não | Auditoria no banco de dados para saber quando uma alteração (`Status = 2`) ou cancelamento (`Status = 3`) ocorreu. |
| `CnpjEmpresa` | `String` | CNPJ da empresa operadora | Sim | Não | Identificação cadastral da unidade operadora no banco. |
| `NomeEmpresa` | `String` | Razão Social da empresa operadora | Sim | Opcional | Filtro por unidade/empresa (`VM`, `COPISI`, `TIPA`). |
| `TipoDocumentoMotorista` | `String` | Tipo do documento do motorista (ex.: `CNH`) | **Não** | **Não** | **Descartado/Sanitizado (LGPD):** Dado pessoal irrelevante para os KPIs operacionais do CCO. |
| `NumeroDocumentoMotorista` | `String` | Número do documento do motorista | **Não** | **Não** | **Descartado/Sanitizado (LGPD):** Dado pessoal sensível mascarado no Back-end. |
| `NomeMotorista` | `String` | Nome completo do motorista | **Não** | **Não** | **Descartado/Sanitizado (LGPD):** Dado pessoal sensível mascarado no Back-end. |
| `CnpjTransportadora` | `String` | CNPJ da transportadora | Sim | Não | Registro auxiliar no banco para futuras análises cadastrais. |
| `NomeTransportadora` | `String` | Razão Social da transportadora | Sim | Opcional | Pode ser usado em filtros secundários ou detalhamento de alertas, sem poluir a visão principal. |
| `CnpjCliente` | `String` | CNPJ do cliente da carga | Sim | Não | Registro auxiliar no banco. |
| `NomeCliente` | `String` | Razão Social do cliente da carga | Sim | Opcional | Filtro secundário de operação por cliente. |
| `Referencia` | `String` | Referência do processo interno do iPort | Sim | Não | Rastreabilidade interna com o sistema iPort. |
| `TipoDocumentoLote` | `String` | Tipo do documento do lote (ex.: `DI`, `BL`) | Sim | Não | Dado aduaneiro/documental; não impacta o giro em tempo real no Grafana. |
| `NumeroDocumentoLote` | `String` | Número do documento do lote | Sim | Não | Dado aduaneiro/documental; mantido apenas no banco. |
| `TipoDocumentoAgendamento` | `String` | Tipo do documento adicional de agendamento | Sim | Não | Dado complementar de agendamento. |
| `NumeroDocumentoAgendamento` | `String` | Número do documento adicional de agendamento | Sim | Não | Dado complementar de agendamento. |
| `Observacao` | `String` | Informações complementares (ex.: Pedido MIC, Proteus) | Sim | Opcional | Exibido apenas em tooltip/detalhe caso haja alguma observação operacional relevante. |

---

## 2. Separação: O que NÃO deve aparecer no Grafana
Para manter o dashboard do CCO limpo, rápido e em conformidade com a **LGPD**, os seguintes campos **não** devem ir para os painéis visuais:
1. **Dados Pessoais do Motorista (`NomeMotorista`, `TipoDocumentoMotorista`, `NumeroDocumentoMotorista`):** Sanitizados no Back-end e não persistidos no banco.
2. **Documentos Burocráticos/Fiscais (`CnpjEmpresa`, `CnpjTransportadora`, `CnpjCliente`, `TipoDocumentoLote`, `NumeroDocumentoLote`, `TipoDocumentoAgendamento`, `NumeroDocumentoAgendamento`):** Mantidos apenas no banco para rastreabilidade, pois poluem a visualização de tempo real do CCO.

---

## 3. Relação dos Campos com os KPIs do MVP e Dependências Externas

| KPI Confirmado do MVP | Campos da API Utilizados | Como será calculado | Depende de outra fonte? |
| :--- | :--- | :--- | :--- |
| **1. Veículos no Giro (Tempo Real)** | `Ticket`, `PlacaVeiculo`, `TipoMovimentacao`, `DataMovimentacao`, `Status` | Veículos que possuem registro de `Entrada` (`Status` 1 ou 2) e ainda **não** possuem registro de `Saída` correspondente para o mesmo `Ticket`/`PlacaVeiculo`. | **Parcialmente:** Como na API Rodoviária a `Entrada` só está disponível para a unidade **VM** (pág. 3 da doc), para `COPISI` e `TIPA` só há `Saída`. |
| **2. Tempo de Giro / Permanência** | `DataMovimentacao` (Entrada vs. Saída), `PlacaVeiculo`, `Local` | Diferença de tempo (`TIMESTAMPDIFF`) entre a `DataMovimentacao` de Entrada e a de Saída (ou o horário atual, se ainda estiver no terminal). | Não para a unidade `VM`. |
| **3. Volume Realizado vs. Volume Manifestado** | `PesoMovimentado`, `NumeroDocumentoLote` (`DI`/`BL`), `Referencia` | Soma contínua de `PesoMovimentado` (`SUM(peso_movimentado)/1000`) comparada ao volume total autorizado/manifestado da operação. Gera **alerta automático** caso `Realizado >= Manifestado`. | **SIM (Volume Manifestado):** A API informa o peso movimentado a cada viagem, mas o *Volume Total Manifestado* do lote/navio precisa vir de tabela de parâmetros/meta no MySQL. |
| **4. Produtividade Operacional (`t/h`) e Viagens por Placa** | `PesoMovimentado`, `DataMovimentacao`, `PlacaVeiculo`, `Ticket` | Confirmado pela COPI (Pergunta 7 e 15): calculado no banco dividindo toneladas movimentadas pelas horas de operação, além de contabilizar o **número de viagens (giros) por `PlacaVeiculo`**. | Não para o cálculo realizado (feito via SQL no nosso MySQL). |
| **5. Comparação com Prancha / Meta** | `PesoMovimentado`, `DataMovimentacao` + *(Meta Externa)* | Comparação percentual e em `t/h` entre a produtividade real e a prancha operacional estipulada. | **SIM (Depende de outra fonte):** Parametrizar o valor da Prancha (`t/h`) em tabela auxiliar no MySQL. |
| **6. Alertas Operacionais (Volume, Prancha, Sobrepeso e Giro)** | `PlacaVeiculo`, `Local`, `DataMovimentacao`, `PesoMovimentado`, `Status` | 1) `Volume Realizado >= Volume Manifestado`;<br>2) `Produtividade < Prancha`;<br>3) Sobrepeso / Tempo excessivo de giro. | **SIM (Parâmetros):** Tabela de parâmetros operacionais no MySQL (`parametros_operacao`) com Volume Manifestado, Prancha (`t/h`) e Peso Máximo. |

---

## 4. Dúvidas Técnicas Registradas (Para Validação com a COPI)
1. **Unicidade do `Ticket` entre Entrada e Saída:** Quando um caminhão entra e depois sai na unidade `VM`, o campo `Ticket` permanece exatamente o mesmo nos dois eventos (`Entrada` e `Saída`), ou cada evento gera um `Ticket` diferente devendo ser conciliado pela `PlacaVeiculo` + janela de tempo?
2. **Entrada Rodoviária para `COPISI` e `TIPA`:** Na página 3 da documentação consta que o relatório de Entrada rodoviária existe *"Somente Unidade VM"*. Como o CCO acompanha o início do giro de veículos nas unidades `COPISI` e `TIPA`?
3. **Peso Movimentado (`PesoMovimentado`):** Na `Entrada`, o `PesoMovimentado` representa o peso bruto/tara inicial e na `Saída` o peso líquido movimentado, ou o peso consolidado só vem preenchido no registro de `Saída`?
4. **Valores de Prancha/Meta e Limites de Alerta:** Quais são os valores oficiais de prancha (meta de produtividade em t/h ou veículos/h) e os tempos limites para os alertas *Normal*, *Atenção* e *Crítico*?

