# Guia Prático do Grafana — Como Visualizar os Dados do MySQL (Sprint 2)

Se você já conectou o banco `fusion_cco` no Grafana mas os painéis ficaram vazios ou difíceis de organizar, siga este guia!

---

## ⚠️ Por que o Grafana às vezes não mostra os dados do MySQL? (Os 2 segredos do Grafana)

Quando você cria um painel no Grafana conectado ao MySQL, existem **duas configurações padrão** que atrapalham se você não mudar:
1. **Trocar de `Builder` para `Code`:** No canto direito da aba da Query, clique em **`Code`** para poder colar o comando `SELECT` SQL.
2. **Trocar `Format` de `Time series` para `Table`:** Logo acima da caixa de SQL, existe a opção **`Format`**. Por padrão ela vem como `Time series` (que exige uma coluna chamada `time`). **Mude sempre para `Table`**! Assim o Grafana aceita qualquer coluna das nossas Views na hora!

---

## 🚀 Jeito 1 (Mais Rápido — Em 10 Segundos): Importar o Dashboard Pronto!

Acabei de criar o arquivo **[`grafana/dashboard-cco-mvp-sprint2.json`](./dashboard-cco-mvp-sprint2.json)** com todos os **8 painéis do CCO já configurados** (com cores, alertas, gauges, gráfico de barras e tabelas).

Para abrir o painel inteiro pronto no seu Grafana:

1. **Primeiro, atualize os dados de teste no seu MySQL:**
   No terminal do projeto, rode:
   ```powershell
   cd backend
   npm run db:setup
   ```
   *(Isso vai criar as 4 Views e inserir 10 movimentações com horários de agora (`NOW()`) para aparecerem em tempo real).*
2. No menu lateral do seu **Grafana**, clique em **Dashboards** → botão azul **New** → **Import**.
3. Clique em **Upload dashboard JSON file** e selecione o arquivo:
   `c:\Users\dethe\OneDrive\Documentos\fusion-squad-cco\grafana\dashboard-cco-mvp-sprint2.json`
4. Na tela seguinte, no campo **MySQL - Fusion CCO**, selecione o seu Data Source do MySQL que você já conectou e clique em **Import**!
5. **Pronto!** Os 8 painéis vão aparecer organizados e coloridos na tela imediatamente!

---

## 🛠️ Jeito 2 (Passo a Passo Manual): Como configurar cada painel no Grafana

Caso você queira criar ou editar os painéis manualmente no Grafana:

### Painel 1: Card "Veículos no Giro Agora"
- **Tipo de visualização (canto superior direito):** `Stat`
- **Format:** `Table` | **Modo:** `Code`
- **SQL:**
  ```sql
  SELECT veiculos_no_giro AS "Veículos no Giro" FROM vw_kpis_operacionais;
  ```

### Painel 2: Velocímetro "Produtividade Real (t/h) vs Prancha"
- **Tipo de visualização:** `Gauge`
- **Format:** `Table` | **Modo:** `Code`
- **SQL:**
  ```sql
  SELECT produtividade_ton_hora AS "Produtividade (t/h)" FROM vw_kpis_operacionais;
  ```
- **Thresholds (barra lateral direita):** Verde = `40`, Laranja = `25`, Vermelho = `0`.

### Painel 3: Velocímetro "Volume Realizado (t) vs Manifestado (150 t)"
- **Tipo de visualização:** `Gauge`
- **Format:** `Table` | **Modo:** `Code`
- **SQL:**
  ```sql
  SELECT volume_realizado_ton AS "Volume Realizado (t)" FROM vw_kpis_operacionais;
  ```
- **Thresholds (barra lateral direita):** Vermelho = `150` (Volume Manifestado atingido!), Laranja = `135`, Verde = `0`.

### Painel 4: Tabela "Veículos no Giro em Tempo Real"
- **Tipo de visualização:** `Table`
- **Format:** `Table` | **Modo:** `Code`
- **SQL:**
  ```sql
  SELECT
    placa_veiculo AS "Placa",
    ticket AS "Ticket",
    local_operacao AS "Etapa / Local",
    tempo_permanencia_min AS "Tempo no Giro (min)",
    peso_entrada_kg AS "Peso (kg)",
    nivel_alerta AS "Status",
    observacao AS "Observação"
  FROM vw_veiculos_no_giro
  ORDER BY tempo_permanencia_min DESC;
  ```

### Painel 5: Gráfico de Barras "Veículos e Volume por Box"
- **Tipo de visualização:** `Bar chart`
- **Format:** `Table` | **Modo:** `Code`
- **SQL:**
  ```sql
  SELECT
    local_operacao AS "Local",
    veiculos_no_giro AS "Veículos no Giro",
    viagens_concluidas AS "Viagens Concluídas",
    volume_realizado_ton AS "Volume (t)"
  FROM vw_movimentacao_por_local;
  ```

### Painel 6: Tabela "Viagens (Giros) por Placa"
- **Tipo de visualização:** `Table`
- **Format:** `Table` | **Modo:** `Code`
- **SQL:**
  ```sql
  SELECT
    placa_veiculo AS "Placa do Veículo",
    nome_transportadora AS "Transportadora",
    viagens_concluidas AS "Viagens Concluídas (Giros)",
    volume_realizado_ton AS "Volume Realizado (t)",
    ultima_movimentacao AS "Última Movimentação"
  FROM vw_viagens_por_veiculo;
  ```

