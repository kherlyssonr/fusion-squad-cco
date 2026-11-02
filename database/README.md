# Estrutura Inicial do Banco de Dados (MySQL) — Sprint 1

Documentação referente ao card **`[Banco] Preparar estrutura inicial do MySQL`** da **Sprint 1**.

---

## 1. Decisões de Modelagem (Sprint 1)
Seguindo as diretrizes do documento de planejamento da Sprint 1 e a especificação oficial **COPI - API Integração de Movimentação Rodoviária - v1.0**:
- **Banco de desenvolvimento:** `fusion_cco` (`utf8mb4_unicode_ci`).
- **Tabela única inicial:** `movimentacoes_rodoviarias` (evitando criar tabelas especulativas antes de integrar novas fontes).
- **Chave Candidata (`Ticket`):** A coluna `ticket` aliada a `tipo_movimentacao` possui uma restrição `UNIQUE KEY uk_ticket_tipo (ticket, tipo_movimentacao)`, permitindo registrar tanto o evento de **Entrada** quanto o de **Saída** e atualizar o registro via `ON DUPLICATE KEY UPDATE` caso a API retorne alterações (`Status = 2`) ou cancelamentos (`Status = 3`).
- **Privacidade / LGPD:** Os campos pessoais do motorista (`NomeMotorista`, `TipoDocumentoMotorista` e `NumeroDocumentoMotorista`) **não foram incluídos** na tabela, pois não são utilizados nos KPIs operacionais do Grafana.

---

## 2. Dicionário de Dados — Tabela `movimentacoes_rodoviarias`

| Coluna no MySQL | Tipo | Campo na API iPort | Obrigatório | Significado e Uso no Projeto |
| :--- | :--- | :--- | :---: | :--- |
| `id` | `BIGINT UNSIGNED` | *(Interno)* | Sim (PK) | Identificador numérico auto-incremental do banco local. |
| `ticket` | `VARCHAR(50)` | `Ticket` | Sim (UK) | **Identificador único da movimentação no iPort.** Usado para conciliar eventos e evitar duplicidade. |
| `unidade` | `ENUM('VM','COPISI','TIPA')` | *(Escopo Token)* | Sim | Identifica a qual empresa/terminal pertence a movimentação. |
| `tipo_movimentacao` | `ENUM('Entrada','Saída')` | `TipoMovimentacao` | Sim (UK) | Indica se o evento é chegada (`Entrada`) ou liberação (`Saída`) do veículo. |
| `placa_veiculo` | `VARCHAR(15)` | `PlacaVeiculo` | Sim | **Principal identificador do veículo.** Essencial para calcular veículos no giro e tempo de permanência. |
| `local_operacao` | `VARCHAR(80)` | `Local` | Não | Identificação do local físico da operação (ex.: `Box 03`). Usado em gráficos de veículos por etapa/local. |
| `data_movimentacao` | `DATETIME` | `DataMovimentacao` | Sim | Data e hora exata da entrada ou saída (convertida de `yyyy/MM/dd HH:mm:ss`). Base para cálculo de tempo e produtividade. |
| `peso_movimentado` | `DECIMAL(12,2)` | `PesoMovimentado` | Não | Peso movimentado na operação em **kg**. Usado para KPIs de volume movimentado. |
| `status` | `TINYINT UNSIGNED` | `Status` | Sim | Situação do registro: `1 = Ativo`, `2 = Alterado`, `3 = Cancelado`. |
| `data_status` | `DATETIME` | `DataStatus` | Não | Data e hora da criação ou correção do registro no iPort. |
| `cnpj_empresa` | `VARCHAR(20)` | `CnpjEmpresa` | Não | CNPJ da empresa operadora. |
| `nome_empresa` | `VARCHAR(150)` | `NomeEmpresa` | Não | Razão social da empresa operadora. |
| `cnpj_transportadora` | `VARCHAR(20)` | `CnpjTransportadora` | Não | CNPJ da transportadora. |
| `nome_transportadora` | `VARCHAR(150)` | `NomeTransportadora` | Não | Razão social da transportadora. |
| `cnpj_cliente` | `VARCHAR(20)` | `CnpjCliente` | Não | CNPJ do cliente da carga. |
| `nome_cliente` | `VARCHAR(150)` | `NomeCliente` | Não | Razão social do cliente da carga. |
| `referencia` | `VARCHAR(60)` | `Referencia` | Não | Referência do processo interno do iPort. |
| `tipo_documento_lote` | `VARCHAR(30)` | `TipoDocumentoLote` | Não | Tipo do documento do lote (ex.: `DI`, `BL`). |
| `numero_documento_lote` | `VARCHAR(60)` | `NumeroDocumentoLote` | Não | Número do documento do lote. |
| `tipo_documento_agendamento` | `VARCHAR(30)` | `TipoDocumentoAgendamento` | Não | Tipo do documento adicional do agendamento. |
| `numero_documento_agendamento` | `VARCHAR(60)` | `NumeroDocumentoAgendamento` | Não | Número do documento adicional do agendamento. |
| `observacao` | `VARCHAR(255)` | `Observacao` | Não | Informações complementares (ex.: Pedido MIC, Proteus). |
| `criado_em` | `TIMESTAMP` | *(Interno)* | Sim | Timestamp de criação do registro no MySQL. |
| `atualizado_em` | `TIMESTAMP` | *(Interno)* | Sim | Timestamp da última atualização do registro no MySQL. |

---

## 3. Como Executar os Scripts SQL

### Opção 1: Pelo script automatizado do Back-end (`npm run db:setup`)
1. Certifique-se de que o serviço do MySQL está rodando e que `DB_USER` e `DB_PASSWORD` estão corretos no arquivo `backend/.env`.
2. Na pasta `backend/`, execute:
   ```bash
   npm run db:setup
   ```
   Esse comando criará automaticamente o banco `fusion_cco`, a tabela `movimentacoes_rodoviarias`, inserirá os registros de teste e mostrará o resultado no terminal.

### Opção 2: Pelo MySQL Workbench / DBeaver / Terminal MySQL
1. Abra e execute o arquivo [`database/schema.sql`](./schema.sql) para criar o banco e a tabela.
2. Em seguida, execute o arquivo [`database/seed_teste.sql`](./seed_teste.sql) para testar a inserção manual e consultar os registros criados.

