<div align="center">

<img src="./docs/img/logos-transparent.png" alt="Logotipos da 3ª edição do Jovem Tech, COPI Operações Integradas e Fusion Squad" width="660" />

# 🚛 Fusion Squad — Monitoramento Operacional do CCO

**Acompanhamento em tempo real do giro de veículos, produtividade e volumes para a COPI.**<br/>
Projeto da 3ª edição do Jovem Tech, com integração ao iPort Solutions e visualização integrada de **Cais (Berços)** e **Armazém AZ (Boxes)** no Grafana.

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL_8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Grafana](https://img.shields.io/badge/Grafana-F46800?style=for-the-badge&logo=grafana&logoColor=white)

[Sobre](#sobre-o-projeto) · [Funcionalidades](#funcionalidades-e-indicadores) · [Instalação](#-instalando-o-fusion-squad) · [Uso](#-usando-o-fusion-squad) · [Documentação](#-documentação) · [Equipe](#-colaboradores)

</div>

---

## Sobre o projeto

O **Fusion Squad** centraliza as movimentações rodoviárias do **iPort Solutions**, utilizado pela **COPI**, para apoiar o **Centro de Controle Operacional (CCO)** no acompanhamento integrado das operações nas unidades **VM**, **COPISI** e **TIPA**.

O back-end autentica via OAuth2 por unidade, consulta entradas e saídas, persiste os registros no MySQL e calcula os indicadores operacionais. A interface principal é um dashboard no **Grafana** com filtros dinâmicos no topo (**Terminal**, **Ambiente Cais / Armazém AZ**, **Berço / Box** e **Operação / Navio**), cartões, medidores, gráfico de barras, tabelas com indicadores circulares (`●`) e quadro de legenda operacional embutido.

O repositório inclui dados de demonstração e um **simulador em tempo real (`npm run demo:live`)** para validar e apresentar o fluxo completo `MySQL → Grafana` sem depender da disponibilidade externa da API.

![Demonstração animada do dashboard integrado do CCO no Grafana](./docs/img/dashboard.gif)

*Animação do painel com o simulador em tempo real em execução, demonstrando a entrada e saída de caminhões, evolução dos alertas (`● Normal`, `● Atenção`, `● Crítico`, `● Crítico (Sobrepeso)`) e controle de volume manifestado.*

## Funcionalidades e indicadores

| Recurso | O que permite acompanhar |
| --- | --- |
| Veículos no giro | Entradas válidas sem saída válida para o mesmo ticket, com indicador circular de status (`●`) |
| Separação Cais e Armazém AZ | Classificação e filtragem por Terminal (`VM`, `COPISI`, `TIPA`), Ambiente (`Cais (Berços)` e `Armazém / AZ (Boxes)`), Local (`Berços 99, 101, 102` e `AZ Boxes 01, 02`) e Operação/Navio |
| Viagens por placa | Quantidade de giros concluídos e volume transportado por veículo |
| Produtividade operacional | Volume movimentado em toneladas por hora (`t/h`) |
| Produtividade versus prancha | Comparação com a meta (**Norma EMAP, Cap. 9**) e percentual de desempenho |
| Volume por berço / box | Distribuição de veículos, viagens e toneladas por etapa operacional |
| Manifestado versus realizado | Atenção a partir de 90% e criticidade ao atingir ou ultrapassar 100% do volume autorizado |
| Alertas operacionais | SLAs oficiais por ambiente (**Cais:** `< 60 min` / `60–119 min` / `>= 120 min`; **Armazém AZ:** `< 30 min` / `30–59 min` / `>= 60 min`), sobrepeso (`> 45 t`) e produtividade abaixo da garantia mínima de `70%` da prancha (**Art. 7.4 da Norma EMAP 2026**) |
| Simulador em tempo real | Script `npm run demo:live` que executa um ciclo de 5 etapas operacionais ao vivo no MySQL, demonstrando a transição automática das etapas do caminhão (`Fila/TOS → Funil → Balança → Gate-out`) |

A chave **ticket + tipo de movimentação** permite reprocessar registros sem duplicação. Os status `1` (Ativo) e `2` (Alterado) participam dos indicadores; o status `3` (Cancelado) é desconsiderado automaticamente.

As consultas ao iPort validam janelas de até **48 horas**. Entradas rodoviárias são consultadas para **VM**; saídas, para **VM**, **COPISI** e **TIPA**. As respostas são sanitizadas por padrão quanto ao nome e documento do motorista (LGPD), e esses campos não são persistidos no banco.

## Arquitetura e tecnologias

```mermaid
flowchart LR
    A[API iPort / COPI] --> B[Back-end Node.js / Express]
    S[Simulador / Dados de Contingência] --> C[(MySQL 8.0)]
    B --> C
    C --> D[4 Views SQL de Indicadores]
    D --> E[Dashboard Grafana / CCO]
    C --> B
    B --> F[API REST de Movimentações e KPIs]
```

| Camada | Tecnologias / responsabilidades |
| --- | --- |
| Back-end | Node.js, Express, CORS e Dotenv |
| Integração | OAuth2 por unidade (`VM`, `COPISI`, `TIPA`), consulta de movimentações e validação de parâmetros |
| Persistência | MySQL 8.0 e driver MySQL2 (`movimentacoes_rodoviarias` e `parametros_operacao`) |
| Indicadores | Cálculos em JavaScript e quatro views SQL (`vw_kpis_operacionais`, `vw_veiculos_no_giro`, `vw_movimentacao_por_local`, `vw_viagens_por_veiculo`) |
| Visualização | Dashboard Grafana com 11 painéis (incluindo legenda operacional), 4 filtros de escopo e auto-refresh de 5 segundos |
| Testes | Test Runner nativo do Node.js e `node:assert/strict` (`24 testes automatizados`) |

## Ajustes e melhorias

- [x] Estruturar o back-end e as rotas de saúde do serviço e do banco.
- [x] Implementar e validar autenticação OAuth2 real nas três unidades (`VM`, `COPISI` e `TIPA`).
- [x] Validar datas, janela de 48 horas, escopo de entrada / saída e proteção LGPD.
- [x] Persistir registros no MySQL com idempotência e atualização de alterados e cancelados.
- [x] Implementar sincronização, lote simulado de contingência e simulador em tempo real (`demo:live`).
- [x] Disponibilizar os seis indicadores do MVP, referências da Norma EMAP (Cap. 9), viagens por placa e quatro views SQL com separação entre Cais (Berços) e Armazém AZ (Boxes).
- [x] Disponibilizar dashboard Grafana sem emojis, com filtros por Terminal/Ambiente/Local/Operação, indicadores circulares (`●`) na tabela, legenda operacional no rodapé e [Manual de Utilização](./docs/MANUAL_DASHBOARD.md).
- [x] Implementar 24 testes automatizados cobrindo regras de negócio, serviços, SLAs oficiais COPI/EMAP e estrutura do dashboard Grafana.
- [ ] Concluir a validação ponta a ponta com o endpoint de movimentação assim que o DNS `hml-api.copiporto.com.br` for liberado pela COPI.
- [ ] Confirmar com a COPI os critérios provisórios de tempo de giro (`60/120 min`) e sobrepeso (`45 t`), conforme o [checklist final de validação](./docs/Pendencias-Tecnicas-para-COPI-FusionSquad.pdf).

## 💻 Pré-requisitos

- **Node.js com npm** (v18+ ou v20+ recomendado).
- **MySQL 8.0** em execução, com usuário autorizado a criar o banco `fusion_cco`, as tabelas e as views.
- **Grafana** (v10+) com Data Source MySQL conectado ao banco `fusion_cco`.
- **Git**, caso faça a instalação por clonagem.

## 🚀 Instalando o Fusion Squad

### 1. Obtenha o projeto e instale as dependências

```bash
git clone https://github.com/kherlyssonr/fusion-squad-cco.git
cd fusion-squad-cco/backend
npm ci
```

### 2. Configure o ambiente

Na pasta `backend/`, copie o arquivo de exemplo:

**Windows / PowerShell:**

```powershell
Copy-Item .env.example .env
```

**Linux / macOS:**

```bash
cp .env.example .env
```

Edite `backend/.env` conforme o seu ambiente:

| Variáveis | Finalidade |
| --- | --- |
| `PORT`, `NODE_ENV` | Porta HTTP (padrão `3000`) e ambiente de execução |
| `DB_HOST`, `DB_PORT` | Endereço e porta do MySQL (padrão `localhost:3306`) |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Credenciais e banco (`fusion_cco`) |
| `IPORT_AUTH_URL`, `IPORT_API_RODOVIARIA_URL` | Endpoints de autenticação e movimentação rodoviária |
| `IPORT_GRANT_TYPE`, `IPORT_BASIC_AUTH`, `IPORT_SCOPE` | Configuração OAuth2 conforme Manual de Solicitação de Token da iPort |
| `IPORT_VM_USERNAME`, `IPORT_VM_PASSWORD` | Credenciais da unidade VM |
| `IPORT_COPISI_USERNAME`, `IPORT_COPISI_PASSWORD` | Credenciais da unidade COPISI |
| `IPORT_TIPA_USERNAME`, `IPORT_TIPA_PASSWORD` | Credenciais da unidade TIPA |

Consulte todas as opções em [`backend/.env.example`](./backend/.env.example). Senhas contendo `#` devem ficar entre aspas duplas (`"..."`).

### 3. Prepare o banco de demonstração

> [!WARNING]
> Execute o comando abaixo somente no banco destinado ao projeto (`fusion_cco`). O script `seed_teste.sql` executa `TRUNCATE TABLE movimentacoes_rodoviarias`, substituindo os registros anteriores por uma massa limpa com horários relativos ao momento atual (`NOW()`).

```bash
npm run db:setup
```

O comando executa, nesta ordem:

1. [`database/schema.sql`](./database/schema.sql): cria o banco `fusion_cco` e a tabela `movimentacoes_rodoviarias`.
2. [`database/views_kpis.sql`](./database/views_kpis.sql): cria a tabela `parametros_operacao` (com referências da Norma EMAP Cap. 9) e as quatro views SQL.
3. [`database/seed_teste.sql`](./database/seed_teste.sql): insere movimentações distribuídas entre Cais (`Berços 99, 101, 102`), Armazém (`AZ - Boxes 01, 02`) e terminais (`VM`, `COPISI`, `TIPA`).

### 4. Inicie o back-end

```bash
npm run dev
```

O endereço padrão é **http://localhost:3000**. Verifique o serviço em **http://localhost:3000/health** e a conexão com o banco em **http://localhost:3000/health/db**.

## ☕ Usando o Fusion Squad

### Visualizar o dashboard no Grafana

1. No Grafana, configure um Data Source **MySQL** apontando para o banco `fusion_cco`.
2. Abra **Dashboards → New → Import**.
3. Importe [`grafana/dashboard-cco-mvp.json`](./grafana/dashboard-cco-mvp.json).
4. Selecione o Data Source MySQL configurado e conclua a importação.

O dashboard reúne **11 painéis** e **4 filtros dinâmicos no topo** (`Terminal / Unidade`, `Ambiente (Cais / Armazém AZ)`, `Berço / Box` e `Operação / Navio`), com atualização automática configurada para **5 segundos**. Para instruções detalhadas de leitura e interpretação dos indicadores, consulte o **[Manual de Utilização do Dashboard](./docs/MANUAL_DASHBOARD.md)** e o **[Guia do Grafana](./grafana/README.md)**.

### Simulador em tempo real para apresentação (`demo:live`)

Para demonstrar o dashboard atualizando ao vivo no Grafana (simulando entradas no Cais e no Armazém AZ, evolução de alertas de tempo `Verde → Amarelo → Vermelho`, detecção de sobrepeso e alerta crítico de Volume Manifestado):

```bash
npm run demo:live
```

- Para alterar o intervalo entre as etapas (por exemplo, a cada **5 segundos**):
  ```bash
  npm run demo:live -- --interval=5
  ```
- Para executar apenas **um ciclo completo** das 5 etapas e restaurar a base automaticamente:
  ```bash
  npm run demo:live -- --once
  ```
- Pressione **`Ctrl + C`** a qualquer momento para encerrar o simulador e restaurar automaticamente o estado inicial do banco.

### Consultar os dados pela API REST

Com o back-end iniciado e o banco preparado, execute no PowerShell:

```powershell
Invoke-RestMethod -Uri 'http://localhost:3000/health'
Invoke-RestMethod -Uri 'http://localhost:3000/api/movimentacoes?unidade=VM'
Invoke-RestMethod -Uri 'http://localhost:3000/api/kpis/resumo'
```

Para sincronizar dados reais da homologação (janela de até 48 horas no formato `yyyy/MM/dd HH:mm:ss`):

```powershell
$consulta = @{
    unidade = 'VM'
    TipoMovimentacao = 1
    DataHoraInicial = '2026/11/23 00:00:00'
    DataHoraFinal = '2026/11/23 12:00:00'
    modoSimulado = $false
} | ConvertTo-Json

Invoke-RestMethod -Method Post `
    -Uri 'http://localhost:3000/api/movimentacoes/sincronizar' `
    -ContentType 'application/json' `
    -Body $consulta
```

### Comandos disponíveis

Execute na pasta `backend/` (ou na raiz do projeto acrescentando `--prefix backend`):

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor com recarga automática (`node --watch`) |
| `npm start` | Inicia o servidor em modo padrão |
| `npm test` | Executa a suíte com os 24 testes automatizados |
| `npm run test:auth` | Testa a autenticação OAuth2 real nas unidades `VM`, `COPISI` e `TIPA` |
| `npm run test:api` | Executa o diagnóstico completo (Token OAuth2 + endpoint de Movimentação Rodoviária) |
| `npm run db:setup` | Recria tabelas, parâmetros, views e popula os dados iniciais de demonstração |
| `npm run demo:live` | Inicia o simulador em tempo real no MySQL para demonstração ao vivo no Grafana |

### Endpoints REST

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/health` ou `/teste` | Verifica se o serviço HTTP está ativo |
| `GET` | `/health/db` | Verifica a conectividade com o banco MySQL |
| `POST` | `/api/auth/token` | Obtém e valida o token OAuth2 por unidade (`VM`, `COPISI`, `TIPA`) |
| `POST` | `/api/movimentacoes/entradas` | Consulta entradas da unidade `VM` no iPort |
| `POST` | `/api/movimentacoes/saidas` | Consulta saídas de `VM`, `COPISI` ou `TIPA` no iPort |
| `POST` | `/api/movimentacoes/consulta` | Consulta o iPort com tipo, unidade e intervalo de até 48h |
| `POST` | `/api/movimentacoes/sincronizar` | Consulta e persiste os dados da API ou grava o lote simulado |
| `GET` | `/api/movimentacoes` | Lista movimentações salvas no MySQL com filtros |
| `GET` | `/api/movimentacoes/sync-logs` | Retorna até 50 logs recentes de sincronização |
| `GET` | `/api/kpis/resumo` | Retorna os 6 KPIs obrigatórios, alertas, veículos no giro e agrupamentos |

## 🧪 Testes

Na pasta `backend/`, execute:

```bash
npm test
```

A suíte automatizada valida **24 cenários** cobrindo saúde do serviço, autenticação, validação de unidade e datas, trava de 48 horas, sanitização LGPD dos dados do motorista, normalização, persistência idempotente no MySQL, atualização de registros alterados (`Status = 2`), descarte de cancelados (`Status = 3`), sincronização, cálculo dos 6 KPIs, separação Cais vs. Armazém AZ, SLAs oficiais (`60/120 min` no Cais e `30/60 min` no Armazém AZ), etapas do caminhão, pranchas da Norma EMAP (incluindo Ureia `200 t/h`) e validação estrutural do dashboard Grafana (`dashboard-cco-mvp.json`).

## Estrutura do projeto

```text
fusion-squad-cco/
├── backend/
│   ├── scripts/             # Setup do banco, simulador ao vivo (demo:live) e testes de integração
│   ├── src/
│   │   ├── config/          # Variáveis de ambiente e pool de conexão MySQL
│   │   ├── controllers/     # Tratamento das requisições HTTP
│   │   ├── repositories/    # Persistência e consultas SQL
│   │   ├── routes/          # Definição das rotas REST
│   │   ├── services/        # Autenticação OAuth2, integração iPort, sincronização e KPIs
│   │   └── app.js           # Configuração da aplicação Express
│   ├── tests/               # Suíte com 24 testes automatizados
│   ├── .env.example         # Modelo de variáveis de ambiente
│   ├── index.js             # Inicialização do servidor
│   └── package.json         # Dependências e scripts npm
├── database/                # Schema, parâmetros (Norma EMAP Cap. 9), 4 views SQL e seed
├── docs/                    # Manual do dashboard, mapeamento de dados e checklist final COPI
├── grafana/                 # Dashboard JSON importável (v4) e guia de configuração
└── README.md
```

## 📚 Documentação

| Documento | Conteúdo |
| --- | --- |
| [Manual de utilização do dashboard](./docs/MANUAL_DASHBOARD.md) | Guia de leitura do painel, indicadores, cores, critérios provisórios e boas práticas para o CCO |
| [Autenticação iPort](./docs/fluxo-autenticacao-iport.md) | Especificação do fluxo OAuth2 e validação nas unidades `VM`, `COPISI` e `TIPA` |
| [Mapa de campos e KPIs](./docs/mapa-campos-api-kpis.md) | Relação entre os campos da API, proteção LGPD e fórmulas dos indicadores |
| [MVP e pendências técnicas](./docs/mvp-e-pendencias-tecnicas.md) | Requisitos confirmados do MVP e matriz de cobertura da API |
| [Validação final com a COPI (PDF)](./docs/Pendencias-Tecnicas-para-COPI-FusionSquad.pdf) | Checklist objetivo de 1 página com as 5 confirmações finais enviadas à COPI |
| [Resposta sanitizada de exemplo](./docs/exemplo-resposta-movimentacao-sanitizado.json) | Exemplo de payload da API de Movimentação Rodoviária com dados pessoais mascarados |
| [Banco de dados e views](./database/README.md) | Estrutura das tabelas e das 4 views SQL consumidas pelo Grafana |
| [Guia do Grafana](./grafana/README.md) | Passo a passo de importação e configuração do dashboard |

## 🤝 Colaboradores

Projeto desenvolvido pela equipe **Fusion Squad**, no contexto do **Jovem Tech — 3ª edição**, para o desafio de monitoramento operacional do CCO da **COPI**:

| Integrante | Papel / Área |
| --- | --- |
| **Kherlysson R.** | Product Owner (PO) |
| **Oscar Jr.** | Scrum Master (SM) & Front-end / Grafana |
| **Sibelly** | Análise de Dados e Mapeamento de KPIs |
| **João Victor** | Front-end / Grafana |
| **Ana Clara** | Front-end / Grafana |
| **Tallison** | Back-end |
| **Natan** | Back-end |
| **Paulo Adriel** | Back-end |
| **Lucas Daniel** | QA e Testes |

## 📝 Licença

Este projeto utiliza a licença **ISC**, conforme declarado em [`backend/package.json`](./backend/package.json).
