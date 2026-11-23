<div align="center">

<img src="./docs/img/logosss.png" alt="Logotipos da 3ª edição do Jovem Tech, COPI Operações Integradas e Fusion Squad" width="660" />

# 🚛 Fusion Squad — Monitoramento Operacional do CCO

**Acompanhamento do giro de veículos, produtividade e volumes para a COPI.**<br/>
Projeto da 3ª edição do Jovem Tech, com integração ao iPort Solutions e visualização no Grafana.

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL_8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Grafana](https://img.shields.io/badge/Grafana-F46800?style=for-the-badge&logo=grafana&logoColor=white)

[Sobre](#sobre-o-projeto) · [Funcionalidades](#funcionalidades-e-indicadores) · [Instalação](#-instalando-o-fusion-squad) · [Uso](#-usando-o-fusion-squad) · [Documentação](#-documentação) · [Equipe](#-colaboradores)

</div>

---

## Sobre o projeto

O **Fusion Squad** centraliza movimentações rodoviárias do **iPort Solutions**, utilizado pela **COPI**, para apoiar o **Centro de Controle Operacional (CCO)** no acompanhamento das operações.

O back-end consulta entradas e saídas, persiste os registros no MySQL e calcula indicadores operacionais. A interface principal é um dashboard no Grafana com cartões, medidores, gráficos e tabelas para acompanhar veículos no pátio, viagens por placa, volumes movimentados e situações de atenção ou criticidade.

O repositório inclui dados de demonstração para validar o fluxo MySQL → Grafana sem depender da API externa. A operação com dados reais depende das credenciais e da disponibilidade da homologação da COPI.

![Dashboard integrado de monitoramento do CCO no Grafana, com veículos no pátio, produtividade, volumes, alertas e desempenho por box](./docs/img/dashboard.jpeg)

*Visão do painel com dados de demonstração. Os valores e o tempo de permanência variam conforme os registros e o momento da consulta.*

## Funcionalidades e indicadores

| Recurso | O que permite acompanhar |
| --- | --- |
| Veículos no giro | Entradas válidas sem saída válida para o mesmo ticket |
| Viagens por placa | Quantidade de giros concluídos e volume transportado por veículo |
| Produtividade operacional | Volume movimentado em toneladas por hora (`t/h`) |
| Produtividade versus prancha | Comparação com a meta e percentual de desempenho |
| Volume por local / box | Distribuição de veículos, viagens e toneladas por etapa operacional |
| Manifestado versus realizado | Atenção a partir de 90% e criticidade ao atingir ou ultrapassar 100% do volume autorizado |
| Alertas operacionais | Tempo de permanência, sobrepeso e produtividade abaixo da meta |
| Sincronização | Consulta da API ou uso explícito de lote simulado, com gravação e atualização no MySQL |

A chave **ticket + tipo de movimentação** permite reprocessar registros sem duplicação. Os status `1` (Ativo) e `2` (Alterado) participam dos indicadores; o status `3` (Cancelado) é desconsiderado.

As consultas ao iPort validam janelas de até **48 horas**. Entradas rodoviárias são consultadas para **VM**; saídas, para **VM**, **COPISI** e **TIPA**. As respostas são sanitizadas por padrão quanto ao nome e documento do motorista, e esses campos não são mapeados para as colunas de persistência.

## Arquitetura e tecnologias

```mermaid
flowchart LR
    A[API iPort / COPI] --> B[Back-end Node.js / Express]
    S[Lote simulado de contingência] --> B
    B --> C[(MySQL 8.0)]
    C --> D[Views SQL de indicadores]
    D --> E[Dashboard Grafana / CCO]
    C --> B
    B --> F[API REST de movimentações e KPIs]
```

| Camada | Tecnologias / responsabilidades |
| --- | --- |
| Back-end | Node.js, Express, CORS e Dotenv |
| Integração | OAuth2 por unidade, consulta de movimentações e validação de parâmetros |
| Persistência | MySQL 8.0 e driver MySQL2 |
| Indicadores | Cálculos em JavaScript e quatro views SQL para o Grafana |
| Visualização | Dashboard Grafana com 10 painéis e atualização configurada para 10 segundos |
| Testes | Test Runner nativo do Node.js e `node:assert/strict` |

O Grafana consulta o MySQL diretamente. A atualização visual a cada 10 segundos não executa a sincronização com o iPort: a ingestão é acionada pela rota de sincronização, e o código atual não inclui um agendador periódico.

## Ajustes e melhorias

- [x] Estruturar o back-end e as rotas de saúde do serviço e do banco.
- [x] Implementar autenticação por unidade e consulta de movimentações.
- [x] Validar datas, janela de 48 horas e escopo de entrada / saída.
- [x] Persistir registros com atualização de alterados e cancelados.
- [x] Implementar sincronização e lote simulado de contingência.
- [x] Disponibilizar os seis indicadores do MVP, viagens por placa e quatro views SQL.
- [x] Disponibilizar dashboard com indicadores e desempenho por box.
- [x] Implementar 19 testes automatizados para regras e serviços.
- [ ] Concluir a validação ponta a ponta com a API de movimentação em homologação.
- [ ] Confirmar com a COPI os limites de tempo e sobrepeso e o fluxo entre unidades.
- [ ] Alinhar os parâmetros e as bases de cálculo utilizados pela API de KPIs e pelas views SQL.

Conforme o [registro de pendências de 12/11/2026](./docs/mvp-e-pendencias-tecnicas.md), a autenticação havia sido validada nas três unidades, enquanto a API de movimentação aguardava resolução de DNS (`ENOTFOUND`). Esse é um registro histórico da equipe; a disponibilidade externa não foi revalidada para esta revisão do README.

## 💻 Pré-requisitos

- **Node.js com npm**. A suíte foi verificada nesta revisão com Node.js `24.18.0`; o projeto não declara uma versão mínima no `package.json`.
- **MySQL 8.0** em execução, com um usuário autorizado a criar o banco, as tabelas e as views no ambiente de demonstração.
- **Grafana** com acesso ao MySQL para visualizar o dashboard.
- **Git**, caso faça a instalação por clonagem.
- Credenciais iPort e acesso à homologação para consultar dados reais. A demonstração com dados SQL não exige essas credenciais.

## 🚀 Instalando o Fusion Squad

### 1. Obtenha o projeto e instale as dependências

```bash
git clone https://github.com/kherlyssonr/fusion-squad-cco.git
cd fusion-squad-cco/backend
npm ci
```

Se já tiver o repositório, entre em `backend/` e execute `npm ci`.

### 2. Configure o ambiente

Na pasta `backend/`, copie o arquivo de exemplo.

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
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Credenciais e banco; use `fusion_cco` para os scripts SQL fornecidos |
| `IPORT_AUTH_URL`, `IPORT_API_RODOVIARIA_URL` | Endpoints de autenticação e movimentação |
| `IPORT_GRANT_TYPE`, `IPORT_BASIC_AUTH`, `IPORT_SCOPE` | Configuração OAuth2 conforme os dados fornecidos pela integração |
| `IPORT_VM_USERNAME`, `IPORT_VM_PASSWORD` | Credenciais da unidade VM |
| `IPORT_COPISI_USERNAME`, `IPORT_COPISI_PASSWORD` | Credenciais da unidade COPISI |
| `IPORT_TIPA_USERNAME`, `IPORT_TIPA_PASSWORD` | Credenciais da unidade TIPA |

Consulte todas as opções em [`backend/.env.example`](./backend/.env.example). Senhas com `#` devem ficar entre aspas. Mantenha credenciais reais no `.env`, que está ignorado pelo Git. As URLs de boxes e bateladas estão previstas na configuração, mas não possuem rotas de integração implementadas neste MVP.

### 3. Prepare o banco de demonstração

> [!WARNING]
> Execute o comando abaixo somente em um banco destinado à demonstração. O script `seed_teste.sql` executa `TRUNCATE TABLE movimentacoes_rodoviarias`, apagando as movimentações existentes antes de inserir os dados de teste. O setup também reaplica os parâmetros iniciais. Os scripts SQL utilizam o nome fixo `fusion_cco`.

```bash
npm run db:setup
```

O comando executa, nesta ordem:

1. [`database/schema.sql`](./database/schema.sql): cria o banco e a tabela de movimentações.
2. [`database/views_kpis.sql`](./database/views_kpis.sql): cria os parâmetros e as quatro views.
3. [`database/seed_teste.sql`](./database/seed_teste.sql): insere 10 movimentações com horários relativos ao momento da execução.

### 4. Inicie o back-end

```bash
npm run dev
```

O endereço padrão é **http://localhost:3000**. Verifique o serviço em **http://localhost:3000/health** e o acesso ao banco em **http://localhost:3000/health/db**.

No PowerShell, caso `npm.ps1` seja bloqueado pela política de execução, use `npm.cmd` nos comandos, por exemplo `npm.cmd run dev`.

## ☕ Usando o Fusion Squad

### Visualizar o dashboard no Grafana

1. Configure uma fonte de dados **MySQL**, apontando para o banco `fusion_cco` com um usuário com permissão de leitura.
2. Abra **Dashboards → New → Import** no Grafana.
3. Importe [`grafana/dashboard-cco-mvp-sprint2.json`](./grafana/dashboard-cco-mvp-sprint2.json).
4. Associe a fonte de dados solicitada à conexão MySQL configurada e conclua a importação.

O dashboard reúne **10 painéis**: veículos no giro, veículos em alerta, sobrepeso, produtividade versus prancha, volume realizado versus manifestado, controle de volume, tabela de veículos no pátio, movimentação por box, viagens por placa e desempenho de prancha por local.

Para configurar consultas manualmente, utilize o modo **Code** e o formato **Table**, conforme o [guia do Grafana](./grafana/README.md).

### Consultar os dados pela API

Com o back-end iniciado e o banco preparado, execute no PowerShell:

```powershell
Invoke-RestMethod -Uri 'http://localhost:3000/health'
Invoke-RestMethod -Uri 'http://localhost:3000/api/movimentacoes?unidade=VM'
Invoke-RestMethod -Uri 'http://localhost:3000/api/kpis/resumo'
```

Para sincronizar dados reais, utilize uma janela de até 48 horas com dados disponíveis na homologação. O exemplo solicita entradas da unidade VM; ajuste as datas para o período acordado com a COPI:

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

Repita com `TipoMovimentacao = 2` para sincronizar as saídas. As datas devem seguir exatamente o formato `yyyy/MM/dd HH:mm:ss`.

### Utilizar o lote simulado de contingência

```powershell
$lote = @{ unidade = 'VM'; modoSimulado = $true } | ConvertTo-Json

Invoke-RestMethod -Method Post `
    -Uri 'http://localhost:3000/api/movimentacoes/sincronizar' `
    -ContentType 'application/json' `
    -Body $lote
```

O modo simulado é uma opção explícita; falhas na API externa não o ativam automaticamente. Diferentemente do seed SQL, esse lote contém datas fixas de **02/04/2026**. Para uma demonstração com horários recentes no Grafana, utilize o setup SQL no banco de demonstração.

### Comandos disponíveis

Execute na pasta `backend/`:

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor com recarga pelo `node --watch` |
| `npm start` | Inicia o servidor sem modo de observação |
| `npm test` | Executa os testes das Sprints 1 e 2 |
| `npm run test:auth` | Testa a autenticação iPort nas unidades VM, COPISI e TIPA |
| `npm run test:api` | Executa o script de diagnóstico da API rodoviária |
| `npm run db:setup` | Recria as views, reaplica parâmetros e substitui as movimentações por dados de demonstração |

### Endpoints REST

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/health` ou `/teste` | Verifica se o serviço está ativo |
| `GET` | `/health/db` | Verifica a conectividade com o MySQL |
| `POST` | `/api/auth/token` | Valida a obtenção do token por unidade; retorna metadados e prévia do token |
| `POST` | `/api/movimentacoes/entradas` | Consulta entradas da unidade VM no iPort |
| `POST` | `/api/movimentacoes/saidas` | Consulta saídas de VM, COPISI ou TIPA no iPort |
| `POST` | `/api/movimentacoes/consulta` | Consulta o iPort com tipo, unidade e intervalo informados |
| `POST` | `/api/movimentacoes/sincronizar` | Consulta e persiste os dados ou grava o lote simulado |
| `GET` | `/api/movimentacoes` | Lista dados salvos, com filtros `unidade`, `tipoMovimentacao`, `placa`, `status` e `limite` |
| `GET` | `/api/movimentacoes/sync-logs` | Retorna até 50 logs recentes de sincronização, mantidos em memória |
| `GET` | `/api/kpis/resumo` | Retorna indicadores, alertas, veículos no giro e agrupamentos por placa e local |

Os logs são perdidos quando o processo é reiniciado. A consulta de movimentações ao iPort não persiste dados por si só; para gravá-los, utilize a rota de sincronização.

### Parâmetros e limites atuais

Os valores iniciais são **150 t** de volume manifestado, **40 t/h** de prancha geral, **60 minutos** para atenção, **120 minutos** para criticidade e peso **acima de 45.000 kg** para sobrepeso. Esses valores são referências de demonstração e dependem de confirmação operacional.

Na implementação atual, a view geral usa o registro `PADRAO` de `parametros_operacao` para volume e prancha. A view de veículos mantém os limites de tempo e peso no próprio SQL, e a view por local usa meta fixa de **15 t/h**. A API de resumo calcula indicadores em JavaScript sobre até **1.000 registros**, com parâmetros padrão próprios e opções de consulta `volumeManifestadoTon` e `metaPranchaTonHora`.

A API e as views também usam referências de tempo diferentes para permanência: o cálculo JavaScript usa a maior data do lote quando não recebe uma referência explícita, enquanto a view considera `NOW()`. As consultas do dashboard fornecido agregam registros válidos sem aplicar o intervalo de tempo selecionado no Grafana. Considere essas diferenças ao comparar resultados e alterar metas.

## 🧪 Testes

Na pasta `backend/`, execute:

```bash
npm test
```

A suíte cobre saúde do serviço, validação de unidade e datas, limite de 48 horas, sanitização dos campos do motorista, normalização, persistência com executor MySQL simulado, reprocessamento, sincronização e cálculos de KPIs.

Nesta revisão, os **19 testes passaram** com Node.js `24.18.0`, usando o comando abaixo para contornar a restrição de criação de subprocessos do ambiente de execução:

```bash
node --test --test-isolation=none tests/health.test.js tests/sprint2.test.js
```

Esse resultado valida a suíte existente; não comprova a integração ponta a ponta com MySQL, Grafana e homologação iPort. O checklist complementar está em [`docs/checklist-qa-integracao.md`](./docs/checklist-qa-integracao.md).

## Estrutura do projeto

```text
fusion-squad-cco/
├── backend/
│   ├── scripts/             # Setup do banco e diagnósticos da integração
│   ├── src/
│   │   ├── config/          # Ambiente e conexão MySQL
│   │   ├── controllers/     # Tratamento das requisições HTTP
│   │   ├── repositories/    # Persistência e consultas ao banco
│   │   ├── routes/          # Rotas REST
│   │   ├── services/        # Autenticação, integração, sincronização e KPIs
│   │   └── app.js           # Configuração do Express
│   ├── tests/               # Testes automatizados das Sprints 1 e 2
│   ├── .env.example         # Modelo de configuração
│   ├── index.js             # Inicialização do servidor
│   └── package.json         # Dependências e comandos
├── database/                # Schema, parâmetros, views e carga de demonstração
├── docs/                    # Documentação técnica e relatórios em PDF
├── grafana/                 # Dashboard importável e guia de configuração
└── README.md
```

## 📚 Documentação

| Documento | Conteúdo |
| --- | --- |
| [Índice da documentação](./docs/README.md) | Referências técnicas, responsáveis e relatórios |
| [Autenticação iPort](./docs/fluxo-autenticacao-iport.md) | Fluxo OAuth2 e diagnóstico por unidade |
| [Mapa de campos e KPIs](./docs/mapa-campos-api-kpis.md) | Campos da API, indicadores e tratamento dos dados |
| [MVP e pendências técnicas](./docs/mvp-e-pendencias-tecnicas.md) | Requisitos e pontos de alinhamento com a COPI |
| [Checklist de QA](./docs/checklist-qa-integracao.md) | Cenários de validação da integração |
| [Resposta sanitizada de exemplo](./docs/exemplo-resposta-movimentacao-sanitizado.json) | Exemplo de payload da API |
| [Banco de dados e views](./database/README.md) | Estrutura MySQL e consultas de apoio |
| [Guia do Grafana](./grafana/README.md) | Importação e montagem manual dos painéis |
| [Resumo da Sprint 1](./docs/Resumo-Backend-Sprint1-FusionSquad.pdf) | Entregas iniciais do back-end |
| [Planejamento da Sprint 2](./docs/Planejamento-Sprint2-FusionSquad.pdf) | Organização das entregas da segunda sprint |
| [Entregas da Sprint 2](./docs/Relatorio-Entregas-Sprint2-FusionSquad.pdf) | Persistência, sincronização, indicadores e dashboard |
| [Diagnóstico do projeto](./docs/Diagnostico-Estado-Atual-Desafio02-FusionSquad.pdf) | Comparação entre requisitos e entregas |
| [Pendências para a COPI](./docs/Pendencias-Tecnicas-para-COPI-FusionSquad.pdf) | Pontos de alinhamento técnico e operacional |
| [Planejamento da Sprint 3](./docs/Planejamento-Sprint3-FusionSquad.pdf) | Evoluções previstas para a etapa final |

## 📫 Contribuindo

1. Crie um fork do repositório ou uma branch de trabalho, conforme o acesso da equipe.
2. Crie a branch com `git checkout -b feat/minha-melhoria`.
3. Implemente a alteração e atualize a documentação relacionada.
4. Execute `npm test` na pasta `backend/` quando alterar o código.
5. Faça o commit, envie a branch e abra um pull request descrevendo a mudança e sua validação.

Utilize dados fictícios ou sanitizados nos exemplos e mantenha credenciais fora dos commits.

## 🤝 Colaboradores

Projeto desenvolvido pela equipe **Fusion Squad**, no contexto do **Jovem Tech — 3ª edição**, para o desafio de monitoramento operacional da **COPI**.

Responsáveis identificados no [índice técnico do projeto](./docs/README.md):

| Integrante | Área |
| --- | --- |
| Kherlysson R. | Product Owner e consolidação do MVP |
| Tallison | Back-end |
| Natan | Back-end |
| Paulo Adriel | Back-end |
| Sibelly | Análise de dados e mapeamento de KPIs |
| Lucas Daniel | QA e testes |

Esta relação reflete os responsáveis citados na documentação técnica e pode ser complementada pela equipe.

## 📝 Licença

O arquivo [`backend/package.json`](./backend/package.json) declara a licença **ISC**. O repositório ainda não contém um arquivo `LICENSE` com o texto e as condições de licenciamento do projeto completo.

## Créditos

A organização deste README foi adaptada do [readme-template de iuricode](https://github.com/iuricode/readme-template), fornecido como referência, especialmente do modelo para repositórios. O conteúdo técnico foi elaborado a partir do código e da documentação deste projeto.
