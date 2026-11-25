const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');

const argIntervalo = process.argv.find((arg) => arg.startsWith('--interval='));
const INTERVALO_PADRAO_SEGUNDOS = argIntervalo
    ? Number(argIntervalo.split('=')[1])
    : Number(process.env.DEMO_INTERVAL_SEC || 10);
const MODO_UNICO = process.argv.includes('--once');

const aguardar = (segundos) => new Promise((resolve) => setTimeout(resolve, segundos * 1000));

const mostrarResumoKpis = async (connection, tituloEtapa) => {
    const [kpisRows] = await connection.query(`
        SELECT
            veiculos_no_giro AS "No Giro",
            veiculos_com_alerta AS "Em Alerta",
            veiculos_com_sobrepeso AS "Sobrepeso",
            CONCAT(produtividade_ton_hora, ' t/h') AS "Produtividade",
            CONCAT(volume_realizado_ton, ' / ', volume_manifestado_ton, ' t') AS "Volume (Real/Manif)",
            alerta_controle_volume AS "Status Manifesto"
        FROM vw_kpis_operacionais;
    `);

    const [giroRows] = await connection.query(`
        SELECT
            unidade AS "Terminal",
            ambiente_operacao AS "Ambiente",
            local_operacao AS "Berço / Box",
            etapa_fluxo AS "Etapa Oficial COPI",
            placa_veiculo AS "Placa",
            CONCAT(tempo_permanencia_min, ' min') AS "Tempo Giro",
            CONCAT(peso_entrada_kg, ' kg') AS "Peso Balança",
            nivel_alerta AS "Indicador (●)"
        FROM vw_veiculos_no_giro
        ORDER BY tempo_permanencia_min DESC;
    `);

    console.log('\n------------------------------------------------------------------------');
    console.log(`🎬 ${tituloEtapa}`);
    console.log('------------------------------------------------------------------------');
    console.table(kpisRows);
    console.log('🚛 Monitoramento de Veículos no Giro (Cais / Berços + Armazém AZ / Boxes):');
    console.table(giroRows);
};

const resetarParaBaseInicial = async (connection, seedSql) => {
    await connection.query(seedSql);
};

const executarDemoLive = async () => {
    console.log('========================================================================');
    console.log(' 🔴 SIMULADOR EM TEMPO REAL PARA APRESENTAÇÃO — FUSION SQUAD (CCO)');
    console.log('    Cais (Berços 99, 101, 102) + Armazém AZ (Boxes 01, 02) | VM, COPISI, TIPA');
    console.log('========================================================================');
    console.log(`⏱️  Intervalo entre eventos: ${INTERVALO_PADRAO_SEGUNDOS} segundos`);
    console.log('📊 Abra o Grafana em http://localhost:3000 com auto-refresh em 5s ou 10s.');
    console.log('🛑 Pressione Ctrl + C a qualquer momento para encerrar e restaurar a base.\n');

    const seedPath = path.resolve(__dirname, '../../database/seed_teste.sql');
    const seedSql = fs.readFileSync(seedPath, 'utf8');

    let connection;
    try {
        connection = await mysql.createConnection({
            host: env.db.host,
            port: env.db.port,
            user: env.db.user,
            password: env.db.password,
            database: env.db.database,
            multipleStatements: true,
        });

        let encerrando = false;
        process.on('SIGINT', async () => {
            if (encerrando) return;
            encerrando = true;
            console.log('\n\n🔄 Encerrando simulação... Restaurando base padrão (seed_teste.sql)...');
            try {
                await resetarParaBaseInicial(connection, seedSql);
                console.log('✅ Base restaurada para o estado inicial com sucesso!');
            } catch (err) {
                console.error('⚠️ Não foi possível restaurar a base automaticamente:', err.message);
            } finally {
                await connection.end();
                process.exit(0);
            }
        });

        let ciclo = 1;
        do {
            console.log(`\n==================== INICIANDO CICLO DE DEMO #${ciclo} ====================`);

            // ETAPA 1/5: Estado Inicial Limpo (Cais Berço 101 [VM], Armazém AZ Box 02 [COPISI], Cais Berço 99 [TIPA])
            await resetarParaBaseInicial(connection, seedSql);
            await mostrarResumoKpis(
                connection,
                'ETAPA 1/5 — Cenário Inicial: 3 veículos (Cais Berço 101 [VM], AZ Box 02 [COPISI], Cais Berço 99 [TIPA]) | Volume: 118.8 t'
            );
            await aguardar(INTERVALO_PADRAO_SEGUNDOS);

            // ETAPA 2/5: Entrada de 2 novos caminhões (1 no Armazém AZ Box 01 [VM] e 1 no Cais Berço 102 [COPISI])
            await connection.query(`
                INSERT INTO movimentacoes_rodoviarias (
                    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
                    data_movimentacao, peso_movimentado, status, data_status,
                    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
                    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
                ) VALUES
                (
                    'MOV-2026-00201', 'VM', 'Entrada', 'ITA7D88', 'AZ - Box 01',
                    DATE_SUB(NOW(), INTERVAL 12 MINUTE), 14600.00, 1, DATE_SUB(NOW(), INTERVAL 12 MINUTE),
                    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
                    '22222222000122', 'AgroGrãos Exportadora S.A.', 'EXP-AZ-PORTO', 'BL', 'BL-900100',
                    'Novo veículo em carregamento no Armazém AZ - Box 01 (● Normal)'
                ),
                (
                    'MOV-2026-00202', 'COPISI', 'Entrada', 'MRN8E44', 'Cais - Berço 102',
                    DATE_SUB(NOW(), INTERVAL 8 MINUTE), 15100.00, 1, DATE_SUB(NOW(), INTERVAL 8 MINUTE),
                    '00000000000100', 'COPI Operações Portuárias S.A.', '33333333000133', 'NorteSul Transportes S.A.',
                    '44444444000144', 'Fertilizantes Maranhão S.A.', 'NAVIO-102-GRAOS', 'DI', 'DI-778899',
                    'Novo veículo posicionado no Cais - Berço 102 (● Normal)'
                );
            `);
            await mostrarResumoKpis(
                connection,
                'ETAPA 2/5 — Gate-in Cais & Armazém: +2 caminhões (ITA7D88 no AZ Box 01 e MRN8E44 no Cais Berço 102) -> Giro subiu para 5!'
            );
            await aguardar(INTERVALO_PADRAO_SEGUNDOS);

            // ETAPA 3/5: Evolução de Etapas e Tempo no Cais (SLA ~60 min) e no Armazém AZ (SLA ~30 min, Crítico >= 60 min)
            await connection.query(`
                UPDATE movimentacoes_rodoviarias
                SET data_movimentacao = DATE_SUB(NOW(), INTERVAL 68 MINUTE),
                    observacao = 'Atraso na fila da 2ª pesagem do Cais - Berço 101 (Mudou para ● Atenção > 60 min - Slide 2 COPI)'
                WHERE ticket = 'MOV-2026-00109' AND tipo_movimentacao = 'Entrada';

                UPDATE movimentacoes_rodoviarias
                SET data_movimentacao = DATE_SUB(NOW(), INTERVAL 65 MINUTE),
                    observacao = 'Retenção por limpeza de pista (Ureia - Slide 6) no AZ Box 02 (● Crítico >= 60 min)'
                WHERE ticket = 'MOV-2026-00110' AND tipo_movimentacao = 'Entrada';

                UPDATE movimentacoes_rodoviarias
                SET data_movimentacao = DATE_SUB(NOW(), INTERVAL 24 MINUTE),
                    observacao = 'Carregamento concluído (~13m) — Avançou para 2ª Pesagem na Balança do AZ Box 01 (● Normal)'
                WHERE ticket = 'MOV-2026-00201' AND tipo_movimentacao = 'Entrada';

                UPDATE movimentacoes_rodoviarias
                SET data_movimentacao = DATE_SUB(NOW(), INTERVAL 35 MINUTE),
                    observacao = 'Placa puxada no TOS/SICOPI — Avançou para carregamento no Funil do Cais Berço 102 (● Normal)'
                WHERE ticket = 'MOV-2026-00202' AND tipo_movimentacao = 'Entrada';
            `);
            await mostrarResumoKpis(
                connection,
                'ETAPA 3/5 — Avanço de Etapas e SLA: ITA7D88 e MRN8E44 avançaram de etapa; CCO3A11 (● Atenção) e CCO4B22 (● Crítico)!'
            );
            await aguardar(INTERVALO_PADRAO_SEGUNDOS);

            // ETAPA 4/5: Saída do Armazém AZ Box 01 -> Volume entra em ATENÇÃO (>= 90%) + Sobrepeso no Cais Berço 102
            await connection.query(`
                INSERT INTO movimentacoes_rodoviarias (
                    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
                    data_movimentacao, peso_movimentado, status, data_status,
                    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
                    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
                ) VALUES (
                    'MOV-2026-00201', 'VM', 'Saída', 'ITA7D88', 'AZ - Box 01',
                    NOW(), 20000.00, 1, NOW(),
                    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
                    '22222222000122', 'AgroGrãos Exportadora S.A.', 'EXP-AZ-PORTO', 'BL', 'BL-900100',
                    'Giro concluído no Armazém AZ - Box 01 (+20t expedidas)'
                );

                UPDATE movimentacoes_rodoviarias
                SET peso_movimentado = 47200.00,
                    observacao = 'Excesso de peso detectado na balança do Cais - Berço 102 (● Crítico Sobrepeso > 45t)'
                WHERE ticket = 'MOV-2026-00202' AND tipo_movimentacao = 'Entrada';
            `);
            await mostrarResumoKpis(
                connection,
                'ETAPA 4/5 — Giro Concluído no AZ + Sobrepeso no Cais: ITA7D88 saiu (+20t -> Volume em ATENÇÃO >= 90%) e MRN8E44 acusou Sobrepeso!'
            );
            await aguardar(INTERVALO_PADRAO_SEGUNDOS);

            // ETAPA 5/5: Saída do Cais Berço 101 -> Volume Realizado ultrapassa Manifesto (150 t) -> ALERTA CRÍTICO!
            await connection.query(`
                INSERT INTO movimentacoes_rodoviarias (
                    ticket, unidade, tipo_movimentacao, placa_veiculo, local_operacao,
                    data_movimentacao, peso_movimentado, status, data_status,
                    cnpj_empresa, nome_empresa, cnpj_transportadora, nome_transportadora,
                    cnpj_cliente, nome_cliente, referencia, tipo_documento_lote, numero_documento_lote, observacao
                ) VALUES (
                    'MOV-2026-00109', 'VM', 'Saída', 'CCO3A11', 'Cais - Berço 101',
                    NOW(), 22500.00, 1, NOW(),
                    '00000000000100', 'COPI Operações Portuárias S.A.', '11111111000111', 'TransPorto Logística Ltda.',
                    '44444444000144', 'Fertilizantes Maranhão S.A.', 'NAVIO-101-CARVAO', 'DI', 'DI-778899',
                    'Saída concluída no Cais Berço 101 (+22.5t) -> Volume Manifestado atingido!'
                );
            `);
            await mostrarResumoKpis(
                connection,
                'ETAPA 5/5 — Alerta de Manifesto no Cais: CCO3A11 saiu (+22.5t) -> Volume atingiu 161.3 t (CRÍTICO >= 150 t)!'
            );
            await aguardar(INTERVALO_PADRAO_SEGUNDOS);

            ciclo += 1;
        } while (!MODO_UNICO);

        // Se rodou com --once, restaura o seed no final
        await resetarParaBaseInicial(connection, seedSql);
        console.log('\n✅ Ciclo único concluído e base restaurada com sucesso!');
    } catch (error) {
        console.error('\n❌ Erro durante a execução do simulador ao vivo:', error.message || error.code || error);
        process.exit(1);
    } finally {
        if (connection && MODO_UNICO) {
            await connection.end();
        }
    }
};

executarDemoLive();
