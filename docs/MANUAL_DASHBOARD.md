<div align="center">

<img src="./img/logos-transparent.png" alt="Logotipos Jovem Tech, COPI e Fusion Squad" width="580" />

# Manual de Utilização e Interpretação — Dashboard do CCO

**Painel Integrado de Monitoramento Operacional em Tempo Real: Cais (Berços) & Armazém AZ (Boxes)**  
**Unidades Monitoradas:** `VM` · `COPISI` · `TIPA` | **Fonte de Dados:** `iPort Solutions → MySQL 8.0 → Grafana`

</div>

---

> [!IMPORTANT]
> **Nota de Validação Operacional (Atualizada com Documentos Oficiais COPI & Norma EMAP 2026):** As fórmulas de Produtividade (`t/h`), a garantia mínima de `70%` da Prancha (**Art. 7.4 da Norma EMAP 2026**), as tabelas completas de Prancha de Descarga (**Cap. 9 da Norma EMAP e Slides 4 a 6 da COPI**), os tempos médios de ciclo no **Cais (`~1h carregamento / ~2h retorno` — Slide 2)** e na **Expedição Rodoviária do Armazém Porto (`~13 min carregamento / ~30 min Gate-in ao Gate-out` — Slide 5)** e a proibição de carga não manifestada (**Art. 10.8 da Norma EMAP**) são **Regras Oficiais Confirmadas**. Apenas o limite exato de sobrepeso rodoviário (`45 t`) e a escala reduzida de demonstração (`150 t` / `40 t/h`) permanecem como parâmetros ajustáveis na tabela `parametros_operacao`.

---

## 1. Apresentação do Painel e Finalidade

O **Dashboard Integrado do CCO (Fusion Squad)** foi desenvolvido para resolver a fragmentação de informações no acompanhamento do giro de caminhões entre o **Cais do Porto do Itaqui (Berços)** e os **Armazéns / Terminais da COPI (`VM`, `COPISI` e `TIPA`)**.

Antes do painel, o cruzamento entre entradas/saídas de veículos (sistema *iPort*), metas de prancha (planilhas Excel) e alertas de gargalos ou sobrepeso (mensagens de WhatsApp e rádio) exigia acompanhamento manual em múltiplas telas. O dashboard centraliza toda a operação em uma **única tela atualizada em tempo real**, permitindo ao operador do CCO:

1. Visualizar instantaneamente **quantos veículos estão no giro** e em qual **Terminal**, **Ambiente** (`Cais` ou `Armazém AZ`), **Berço/Box** e **Operação/Navio** cada caminhão está operando.
2. Identificar gargalos de fila e retenções na balança por meio de **indicadores circulares coloridos (`●`)**.
3. Comparar a **Produtividade Real (`t/h`)** com a **Meta de Prancha (`t/h`)** geral e por local.
4. Monitorar o **Volume Realizado (`t`) versus o Volume Manifestado (`t`)**, acionando um alerta visual imediato ao se aproximar (`>= 90%`) ou atingir (`>= 100%`) o limite autorizado do lote/navio.

![Visão Geral do Dashboard Integrado do CCO no Grafana](./img/DASHBOARD%20GRAFANA.jpeg)
*Figura 1 — Visão geral do painel do CCO no Grafana, exibindo filtros superiores, cartões de KPIs, velocímetros, tabelas com indicadores circulares (`●`), gráfico por local e legenda operacional no rodapé.*

---

## 2. Filtros Dinâmicos de Escopo (Topo do Painel)

No topo do dashboard existem **4 filtros interativos** que atualizam todos os cartões, velocímetros, gráficos e tabelas simultaneamente:

| Filtro no Topo | Opções Disponíveis | Como Utilizar no CCO |
| :--- | :--- | :--- |
| **1. Terminal / Unidade** | `Todos`, `VM`, `COPISI`, `TIPA` | Permite visualizar a operação consolidada da COPI (`Todos`) ou isolar um terminal específico. |
| **2. Ambiente (Cais / Armazém AZ)** | `Todos`, `Cais (Berços)`, `Armazém / AZ (Boxes)` | Separa a descarga/embarque de navios no **Cais** das operações internas de expedição/recebimento nos **Boxes do Armazém (AZ)**. |
| **3. Berço / Box** | `Todos`, `Cais - Berço 99`, `Cais - Berço 101`, `Cais - Berço 102`, `AZ - Box 01`, `AZ - Box 02` | Isola um único ponto físico de operação para investigar gargalos de fila ou produtividade daquele berço/box. |
| **4. Operação / Navio** | `Todos`, `NAVIO-99-FERT`, `NAVIO-101-CARVAO`, `NAVIO-102-GRAOS`, `EXP-AZ-PORTO` | Filtra os indicadores pelo código de referência da operação, navio ou lote (`DI` / `BL`). |

---

## 3. Indicadores Principais (KPIs) e Fórmulas de Cálculo

A faixa superior do painel reúne **6 indicadores executivos** (3 cartões numéricos, 2 velocímetros e 1 cartão de status de manifesto):

| # | Painel / KPI | O que Representa | Fórmula de Cálculo no Sistema | Origem da Regra |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Veículos no Giro Agora** | Total de caminhões que deram **Entrada** válida e ainda **não registraram Saída** para o mesmo `Ticket`. | `COUNT(Tickets com Entrada status 1 ou 2 sem Saída correspondente)` | **Regra Oficial** *(API iPort / Desafio 02)* |
| **2** | **Veículos em Alerta** | Quantidade de caminhões atualmente no giro que ultrapassaram o tempo normal (`>= 60 min`) ou estão com sobrepeso (`> 45 t`). | `COUNT(Veículos no giro onde Status = Atenção ou Crítico)` | **Critério Provisório** *(SLA de tempo e peso)* |
| **3** | **Veículos com Sobrepeso** | Caminhões retidos na balança com peso registrado acima do limite operacional configurado (`45.000 kg`). | `COUNT(Veículos no giro onde Peso > 45.000 kg)` | **Regra Oficial (Figura A6)** com limite provisório (`45 t`) |
| **4** | **Produtividade Real (`t/h`) vs. Prancha** | Ritmo real de movimentação em toneladas por hora comparado à meta de prancha configurada. | `Volume Total de Saídas (t) ÷ Horas Decorridas da Operação (mín. 1h)` | **Fórmula Oficial** *(Seções 4 e 8.4 do Desafio 02)* |
| **5** | **Volume Realizado (`t`) vs. Manifestado** | Soma acumulada do peso movimentado nas saídas concluídas (convertido de `kg` para `t`) frente ao volume autorizado no manifesto. | `SUM(PesoMovimentado nas Saídas válidas) ÷ 1000` | **Fórmula Oficial** *(Q&A #15 da COPI)* |
| **6** | **Controle de Volume (Realizado x Manifestado)** | Alerta preventivo e trava visual que avisa o CCO quando o volume movimentado atinge 90% ou 100% do volume manifestado. | `(Volume Realizado ÷ Volume Manifestado) × 100` | **Regra Oficial** *(Q&A #15 / Seção 4)* |

---

## 4. Critérios de Criticidade (Validados pela Apresentação COPI & Norma EMAP 2026)

A tabela abaixo detalha a partir de quais valores cada indicador muda de status no painel:

| Indicador Monitorado | Faixa Normal (Verde) | Faixa de Atenção (Amarelo / Laranja) | Faixa Crítica (Vermelho / Vermelho Escuro) | Fonte Oficial / Classificação |
| :--- | :--- | :--- | :--- | :--- |
| **Tempo no Giro — Cais (`Descarga Direta`)** | **`< 60 min`** *(Carregamento médio `≈ 1h`)* | **`60 a 119 min`** | **`>= 120 min`** *(Ciclo de retorno `≈ 2h`)* | **Confirmado — Slide 2 COPI (Fluxo 1)** |
| **Tempo no Giro — Armazém AZ (`Expedição iPort`)** | **`< 30 min`** *(Carregamento `≈ 13 min` / Gate-in ao Gate-out `≈ 30 min`)* | **`30 a 59 min`** | **`>= 60 min`** | **Confirmado — Slide 5 COPI (Fluxo 3)** |
| **Peso na Balança (Sobrepeso)** | **`<= 45.000 kg`** *(até 45 t)* | — | **`> 45.000 kg`** *(Acima de 45 t → `Crítico Sobrepeso`)* | **Critério Provisório** *(Configurável em `parametros_operacao`)* |
| **Produtividade vs. Prancha (`t/h`)** | **`>= 100% da meta`** *(Ritmo Normal)* | **`70% a 99% da meta`** *(Alerta de perda de ritmo)* | **`< 70% da meta`** *(Abaixo da garantia mínima exigida pela EMAP)* | **Confirmado — Art. 7.4 e Cap. 9 da Norma EMAP 2026** |
| **Controle de Volume (`Realizado x Manifestado`)** | **`< 90% do Manifesto`** *(`NORMAL`)* | **`90% a 99% do Manifesto`** *(`ATENÇÃO`)* | **`>= 100% do Manifesto`** *(`CRÍTICO: MANIFESTO ATINGIDO!`)* | **Confirmado — Q&A #15 COPI & Art. 10.8, I da Norma EMAP** |

> [!NOTE]
> **Tabelas Completas de Prancha Oficial (Slides 4, 5 e 6 da COPI & Cap. 9 da Norma EMAP 2026) cadastradas em `parametros_operacao`:**
> - **Descarga por Esteira Mecanizada (Berço 101):** Carvão Mineral = **`458 t/h`** | Fertilizantes = **`390 t/h`** | Ureia e Nitrogenados = **`320 t/h`** *(medido pela balança de fluxo `BF1`, correias `TC01 a TC05` controladas pelo Elipse)*.
> - **Descarga Direta Convencional sem Esteira (Berços 99 a 103 — 2 Ternos / 1 Terno):** Fertilizantes e Demais Granéis = **`310 t/h` (2T) / `210 t/h` (1T)** | Carvão Mineral = **`375 t/h` (2T) / `262 t/h` (1T)** | Clínquer, Calcário e Antracita = **`300 t/h` (2T) / `200 t/h` (1T)** | Trigo e Arroz = **`280 t/h` (2T) / `200 t/h` (1T)** | Ureia, Bentonita, Escória, Pó de Rocha e Nitrogenados = **`250 t/h` (2T) / `150 t/h` (1T)**.
> - **Expedição Rodoviária — Armazém Porto (Sistema iPort — Slides 5 e 6):** Prancha Padrão = **`250 t/h`** | **Ureia = `200 t/h`** *(reduzida por segurança operacional devido à elevada higroscopicidade da ureia, que absorve umidade, forma torrões e cria camada escorregadia semelhante a sabão nas pistas)*.
> - **Impacto Financeiro de Baixa Performance (Anexo I da Norma EMAP, pág. 39):** O descumprimento das pranchas sujeita a operação à perda de preferência (Art. 7.3 §3º), desatracação (Art. 10.7) e compensação financeira de **`R$ 2.316,32 / hora`** (Granel Sólido Importação) a **`R$ 5.860,85 / hora`** (Granel Sólido Exportação).

---

## 5. Legenda das Cores e Indicadores Visuais

O painel utiliza um padrão visual sem emojis, baseado em códigos de cores de sistemas supervisórios e **indicadores circulares sólidos (`●`)**:

### 5.1. Cores de Criticidade Operacional
* **Verde (`● Normal` / `NORMAL` / `Na meta`):** Operação fluindo dentro dos parâmetros esperados de tempo, peso, produtividade e limite de manifesto.
* **Amarelo / Laranja (`● Atenção` / `ATENÇÃO` / `Abaixo da meta`):** Alerta preventivo. Indica que um veículo ultrapassou 60 minutos no giro, que a produtividade caiu abaixo de 100% da prancha ou que o volume realizado atingiu 90% do manifesto.
* **Vermelho (`● Crítico` / `CRÍTICO: MANIFESTO ATINGIDO!`):** Ação imediata requerida pelo CCO. Indica veículo retido há 120 minutos ou mais, produtividade abaixo de 70% da meta ou volume manifestado atingido/ultrapassado (necessidade de bloquear novas expedições do lote).
* **Vermelho Escuro (`● Crítico (Sobrepeso)`):** Veículo com excesso de peso detectado na balança (`> 45.000 kg`), exigindo retenção e retorno para alívio/ajuste de carga antes da saída.
* **Azul (Card `Veículos no Giro Agora` e barras de volume):** Cor neutra informativa para contagem total de veículos em operação.

### 5.2. Selos de Identificação de Terminal na Tabela
* **Azul (`VM`):** Movimentação vinculada à unidade **VLI / VM**.
* **Roxo (`COPISI`):** Movimentação vinculada à unidade **COPISI**.
* **Azul Escuro (`TIPA`):** Movimentação vinculada à unidade **TIPA**.

---

## 6. Como Interpretar a Tabela de Monitoramento de Veículos no Giro

Localizada no centro-esquerdo do painel (**Painel 7 — Monitoramento em Tempo Real: Veículos no Giro**), esta tabela lista individualmente cada caminhão que está dentro do circuito operacional (ordenado do maior tempo de permanência para o menor):

| Coluna da Tabela | Como Interpretar |
| :--- | :--- |
| **Terminal** | Exibe o selo colorido da unidade responsável pelo registro (`VM`, `COPISI` ou `TIPA`). |
| **Ambiente** | Indica se o caminhão está operando no **`Cais (Berços)`** (azul claro) ou no **`Armazém AZ (Boxes)`** (laranja). |
| **Berço / Box** | Ponto físico exato da operação (ex.: `Cais - Berço 101`, `Cais - Berço 99`, `AZ - Box 01`, `AZ - Box 02`). |
| **Etapa do Fluxo** | Etapa oficial do ciclo do caminhão conforme **Slide 2 COPI (Cais):** `1. PRC → 2. PAN → 3. Berço (Fila) → 4. Registro (TOS/SICOPI) → 5. Funil (Carregamento ~1h) → 6. Balança (2ª Pesagem ~2h) → 7. PAN` ou **Slide 5 COPI (Armazém AZ):** `1. PAN → 2. Gate-in → 3. Balança (1ª Pesagem) → 4. Carregamento (~13m) → 5. Balança (2ª Pesagem) → 6. Gate-out (~30m)`. |
| **Operação / Navio** | Código da operação ou navio ao qual a viagem pertence (ex.: `NAVIO-101-CARVAO`, `EXP-AZ-PORTO`, `EXP-AZ-UREIA`). |
| **Placa** e **Ticket** | Identificação única do caminhão (`PlacaVeiculo`) e número do `Ticket` da viagem no sistema iPort *(dados pessoais do motorista são omitidos em conformidade com a LGPD)*. |
| **Tempo no Giro (min)** | Barra de progresso gradual que cresce e muda de cor automaticamente (**Verde** até 59 min, **Laranja** de 60 a 119 min, **Vermelho** a partir de 120 min). |
| **Peso Balança (kg)** | Peso registrado na pesagem do veículo em quilogramas. Valores acima de `45000` indicam excesso de peso. |
| **Status (`●`)** | Indicador circular colorido: **`● Normal`** (Verde), **`● Atenção`** (Amarelo), **`● Crítico`** (Vermelho) ou **`● Crítico (Sobrepeso)`** (Vermelho Escuro). |
| **Observação Operacional** | Exibe o campo `Observacao` vindo da API do iPort enriquecido com o diagnóstico automático do motivo do alerta (ex.: fila de carregamento, atraso no berço ou retenção para alívio de sobrepeso). |

> [!TIP]
> **Quando um caminhão sai dessa tabela?** Assim que o sistema recebe o registro de **`Saída` (`TipoMovimentacao = 2`)** para o mesmo `Ticket`, o veículo conclui o giro, deixa automaticamente esta tabela e seu peso passa a somar nos indicadores de **Volume Realizado (`t`)**, **Produtividade (`t/h`)** e **Viagens Concluídas**.

---

## 7. Interpretação dos Gráficos e Tabelas Analíticas

### 7.1. Velocímetros (Gauges — Painéis 4 e 5)
* **Produtividade Real (`t/h`) vs. Prancha (`40 t/h`):** O marcador externo mostra onde está a meta (`40 t/h`). Se o arco interno estiver **verde**, o ritmo de expedição/descarga está batendo ou superando a prancha. Se estiver **laranja** ou **vermelho**, há perda de ritmo operacional.
* **Volume Realizado (`t`) vs. Manifestado (`150 t`):** Ao contrário do velocímetro de produtividade, aqui o arco permanece **verde** enquanto há saldo disponível no manifesto (`< 135 t`), fica **laranja** ao entrar na reta final do lote (`135 t a 149,9 t`) e fica **vermelho** quando atinge o limite de `150 t`.

### 7.2. Gráfico de Barras — Movimentação e Volume por Berço e Box (Painel 8)
* Compara lado a lado cada local ativo (`Cais - Berço 99 [TIPA]`, `Cais - Berço 101 [VM]`, `Cais - Berço 102 [COPISI]`, `AZ - Box 01 [VM]`, `AZ - Box 02 [COPISI]`).
* Permite visualizar onde estão concentrados os **Veículos no Giro**, as **Viagens Concluídas** e o **Volume acumulado (`t`)**, facilitando o balanceamento de frota entre berços e boxes.

### 7.3. Tabela — Quantidade de Viagens (Giros) e Volume por Placa (Painel 9)
* Agrupa o histórico por `Placa` e `Transportadora`, mostrando quantas **Entradas** e quantos **Giros Concluídos** cada caminhão já realizou no turno, além de uma barra gradual com o **Volume Total (`t`)** transportado por aquela placa.

### 7.4. Tabela — Desempenho de Prancha por Berço e Box (Painel 10)
* Detalha a produtividade individual (`t/h`) de cada **Berço do Cais** e **Box do Armazém AZ** comparada à sua meta local (`Meta Prancha t/h`).
* Exibe a barra percentual (`% Desempenho`) e o selo **`Na meta (>= 100%)`** em verde ou **`Abaixo (< 100%)`** em laranja.

### 7.5. Quadro de Legenda Operacional Embutida (Painel 11 — Rodapé)
* Fixado na parte inferior do dashboard para consulta imediata do operador do CCO, resumindo todas as faixas de cores, regras da Norma EMAP e instruções de uso dos filtros sem precisar sair da tela do Grafana.

---

## 8. Origem e Frequência de Atualização dos Dados

1. **Origem das Informações:**
   * Os dados são originados nos checkpoints operacionais do sistema **iPort Solutions (COPI)** — leitura de entrada/portaria, coletores nos berços e balanças de pesagem (tara e peso final) — consumidos via endpoint `/IntegracaoMovimentacaoRodoviaria` com autenticação OAuth2 para as unidades **`VM`**, **`COPISI`** e **`TIPA`**.
   * O back-end Node.js valida os dados, aplica a sanitização da **LGPD** (removendo CPF e nome do motorista) e grava os registros na tabela `movimentacoes_rodoviarias` do banco **MySQL 8.0 (`fusion_cco`)**.
   * Registros enviados pela API com **`Status = 2 (Alterado)`** atualizam automaticamente o registro existente; registros com **`Status = 3 (Cancelado)`** são ignorados pelas Views SQL para não distorcer os KPIs.
2. **Frequência de Atualização:**
   * O dashboard do Grafana está configurado com **auto-refresh de 5 segundos (`"refresh": "5s"`)**, consultando diretamente as 4 Views SQL do banco MySQL (`vw_kpis_operacionais`, `vw_veiculos_no_giro`, `vw_movimentacao_por_local` e `vw_viagens_por_veiculo`).
   * Durante demonstrações sem conexão com a rede de homologação da COPI, o comando `npm run demo:live` (na pasta `backend/`) alimenta o MySQL em tempo real a cada 5 ou 10 segundos, reproduzindo fielmente o comportamento vivo do painel.
