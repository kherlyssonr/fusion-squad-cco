require('dotenv').config();
const express = require('express');

const app = express();
const PORT = 3000;

app.use(express.json());

app.get('/teste', (req, res) => {
    res.json({ mensagem: "Servidor rodando e rota de teste respondendo com sucesso!" });
});

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});