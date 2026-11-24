# Guia de Importação e Configuração do Dashboard Grafana (v4)

Guia rápido para importar, configurar e demonstrar o painel **`Fusion Squad — Painel Integrado do CCO: Cais (Berços) & Armazém AZ (Boxes) [VM, COPISI, TIPA]`** no Grafana.

---

## 1. Como Importar o Dashboard Pronto (Em 30 Segundos)

O arquivo **[`grafana/dashboard-cco-mvp-sprint2.json`](./dashboard-cco-mvp-sprint2.json)** já contém todos os **11 painéis** e os **4 filtros dinâmicos de topo** configurados (sem emojis, com indicadores circulares `●` na tabela de veículos e legenda operacional no rodapé).

### Passo a passo:

1. **Prepare o banco de dados MySQL com dados recentes (`NOW()`):**
   ```powershell
   npm run db:setup --prefix backend
   ```
2. **Conecte o MySQL no Grafana (caso ainda não tenha criado o Data Source):**
   - No Grafana (`http://localhost:3000`), acesse **Connections → Data sources → Add data source → MySQL**.
   - Configure **Host:** `localhost:3306` | **Database:** `fusion_cco` | **User/Password:** credenciais do seu MySQL local.
   - Clique em **Save & test**.
3. **Importe o arquivo JSON do painel:**
   - No menu lateral do Grafana, acesse **Dashboards → New → Import**.
   - Clique em **Upload dashboard JSON file** e selecione:
     [`grafana/dashboard-cco-mvp-sprint2.json`](./dashboard-cco-mvp-sprint2.json)
   - Selecione o seu Data Source MySQL no campo **MySQL - Fusion CCO** e clique em **Import** (caso já exista uma versão anterior, marque **Overwrite**).

---

## 2. Estrutura do Painel (11 Painéis + 4 Filtros Superiores)

### 2.1. Filtros Dinâmicos no Topo (`Variables`)
- **`Terminal / Unidade` (`${unidade}`):** `Todos`, `VM`, `COPISI`, `TIPA`
- **`Ambiente (Cais / Armazém AZ)` (`${ambiente}`):** `Todos`, `Cais (Berços)`, `Armazém / AZ (Boxes)`
- **`Berço / Box` (`${local}`):** `Todos`, `Cais - Berço 99`, `Cais - Berço 101`, `Cais - Berço 102`, `AZ - Box 01`, `AZ - Box 02`
- **`Operação / Navio` (`${operacao}`):** `Todos`, `NAVIO-99-FERT`, `NAVIO-101-CARVAO`, `NAVIO-102-GRAOS`, `EXP-AZ-PORTO`

### 2.2. Painéis do Dashboard
1. **Card `Veículos no Giro Agora` (`Stat`):** Total de caminhões operando no Cais e no Armazém AZ.
2. **Card `Veículos em Alerta` (`Stat`):** Contagem de veículos em estado de `Atenção` ou `Crítico`.
3. **Card `Veículos com Sobrepeso` (`Stat`):** Contagem de veículos com peso `> 45.000 kg` na balança.
4. **Velocímetro `Produtividade Real (t/h) vs Prancha (40 t/h)` (`Gauge`):** Compara o ritmo atual em `t/h` com a meta.
5. **Velocímetro `Volume Realizado (t) vs Manifestado (150 t)` (`Gauge`):** Acompanha o saldo do manifesto.
6. **Card `Controle de Volume (Realizado x Manifestado)` (`Stat`):** Muda automaticamente de `NORMAL` (Verde) para `ATENÇÃO >= 90%` (Laranja) e `CRÍTICO: MANIFESTO ATINGIDO!` (Vermelho).
7. **Tabela `Monitoramento em Tempo Real — Veículos no Giro` (`Table`):** Lista cada caminhão com selo do **Terminal**, **Ambiente**, **Berço/Box**, **Operação/Navio**, **Placa**, **Ticket**, barra gradual de **Tempo no Giro (`min`)**, **Peso Balança (`kg`)**, indicador circular de **Status (`● Normal`, `● Atenção`, `● Crítico`, `● Crítico (Sobrepeso)`)** e **Observação Operacional**.
8. **Gráfico de Barras `Movimentação e Volume por Berço (Cais) e Box (Armazém AZ)` (`Bar chart`):** Compara veículos, viagens e volume (`t`) por local.
9. **Tabela `Quantidade de Viagens (Giros) e Volume por Placa` (`Table`):** Histórico de entradas, giros concluídos e volume acumulado por placa.
10. **Tabela `Desempenho de Prancha por Berço (Cais) e Box (Armazém AZ)` (`Table`):** Produtividade (`t/h`), meta de prancha, barra de `% Desempenho` e status `Na meta (>= 100%)` / `Abaixo (< 100%)` por local.
11. **Quadro `Legenda Operacional — Cais, Armazém AZ, Terminais e Criticidade` (`Text / Markdown`):** Guia rápido fixado no rodapé do próprio dashboard.

---

## 3. Como Demonstrar o Painel Atualizando ao Vivo

Com o dashboard aberto no Grafana (auto-refresh configurado em **`5s`** no canto superior direito), execute no terminal:

```powershell
npm run demo:live --prefix backend -- --interval=5
```

O simulador executará um ciclo contínuo de 5 etapas operacionais no banco MySQL (entrada de novos caminhões no Cais e no Armazém AZ, evolução de alertas `● Normal → ● Atenção → ● Crítico`, sobrepeso na balança e estouro do Volume Manifestado). Para encerrar e restaurar a base original, pressione **`Ctrl + C`**.

Para mais detalhes sobre a leitura operacional de cada indicador, consulte o **[Manual de Utilização do Dashboard](../docs/MANUAL_DASHBOARD.md)**.
