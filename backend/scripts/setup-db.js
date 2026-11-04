const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');

const executarSetupBanco = async () => {
    console.log('==============================================================');
    console.log(' SETUP E TESTE DO BANCO DE DADOS MYSQL — FUSION SQUAD (CCO)');
    console.log('==============================================================');
    console.log(`Host: ${env.db.host}:${env.db.port}`);
    console.log(`User: ${env.db.user}`);
    console.log(`Database alvo: ${env.db.database}\n`);

    let connection;
    try {
        // Conecta sem especificar database primeiro para poder rodar o CREATE DATABASE
        connection = await mysql.createConnection({
            host: env.db.host,
            port: env.db.port,
            user: env.db.user,
            password: env.db.password,
            multipleStatements: true,
        });

        console.log('✅ 1. Conectado ao servidor MySQL com sucesso!');

        const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
        const viewsPath = path.resolve(__dirname, '../../database/views_kpis.sql');
        const seedPath = path.resolve(__dirname, '../../database/seed_teste.sql');

        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        await connection.query(schemaSql);
        console.log('✅ 2. Script database/schema.sql executado (banco e tabela criados)!');

        const viewsSql = fs.readFileSync(viewsPath, 'utf8');
        await connection.query(viewsSql);
        console.log('✅ 3. Script database/views_kpis.sql executado (tabela de parâmetros e 4 Views de KPIs criadas)!');

        const seedSql = fs.readFileSync(seedPath, 'utf8');
        const [results] = await connection.query(seedSql);
        console.log('✅ 4. Script database/seed_teste.sql executado (inserção manual testada)!\n');

        // O último statement do seed_teste.sql é o SELECT de validação
        const rows = Array.isArray(results) ? results[results.length - 1] : results;
        console.log('📋 Registros presentes na tabela movimentacoes_rodoviarias:');
        console.table(rows);

        console.log('==============================================================');
        console.log(' Banco de dados MySQL preparado e validado com sucesso!');
        console.log('==============================================================');
    } catch (error) {
        console.error('❌ Falha ao conectar ou executar scripts no MySQL:');
        console.error(`   • Erro: ${error.message}`);
        console.error('\nVerifique se:');
        console.error('1. O serviço do MySQL Server está rodando na sua máquina.');
        console.error('2. As variáveis DB_USER e DB_PASSWORD no arquivo backend/.env estão corretas.');
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
};

executarSetupBanco();

