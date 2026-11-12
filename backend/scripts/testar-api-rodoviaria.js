const { consultarMovimentacaoRodoviaria } = require('../src/services/movimentacaoService');

const formatarDataCopi = (date) => {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(
        date.getHours()
    )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

const executarTesteApiRodoviaria = async () => {
    console.log('===================================================================');
    console.log(' TESTE REAL DE CONSUMO — API MOVIMENTAÇÃO RODOVIÁRIA (COPI / iPORT)');
    console.log('===================================================================');

    // Janela de 48h (ou período informado via argumentos: node scripts/testar-api-rodoviaria.js "2026/04/01 00:00:00" "2026/04/02 23:59:59")
    const agora = new Date();
    const inicio47hAtras = new Date(agora.getTime() - 47 * 60 * 60 * 1000);

    const DataHoraInicial = process.argv[2] || formatarDataCopi(inicio47hAtras);
    const DataHoraFinal = process.argv[3] || formatarDataCopi(agora);

    console.log(`Período consultado: ${DataHoraInicial} até ${DataHoraFinal}\n`);

    const consultas = [
        { unidade: 'VM', TipoMovimentacao: 1, descricao: 'Entrada Rodoviária (Unidade VM)' },
        { unidade: 'VM', TipoMovimentacao: 2, descricao: 'Saída Rodoviária (Unidade VM)' },
        { unidade: 'COPISI', TipoMovimentacao: 2, descricao: 'Saída Rodoviária (Unidade COPISI)' },
        { unidade: 'TIPA', TipoMovimentacao: 2, descricao: 'Saída Rodoviária (Unidade TIPA)' },
    ];

    for (const item of consultas) {
        console.log(`🔄 Consultando ${item.descricao}...`);
        try {
            const res = await consultarMovimentacaoRodoviaria({
                unidade: item.unidade,
                TipoMovimentacao: item.TipoMovimentacao,
                DataHoraInicial,
                DataHoraFinal,
                sanitizar: true,
            });
            console.log(`✅ [${item.unidade} - Tipo ${item.TipoMovimentacao}] Resposta da API:`);
            console.log(`   • Código Retorno:   ${res.codigoMensagemRetorno}`);
            console.log(`   • Mensagem Retorno: ${res.mensagemRetorno}`);
            console.log(`   • Total Registros:  ${res.totalRegistros}`);
            if (res.totalRegistros > 0) {
                console.log(`   • Amostra (1º item):`, JSON.stringify(res.resumoCamposChave[0]));
            }
            console.log('');
        } catch (err) {
            const causa = err.cause
                ? `${err.cause.code || ''} ${err.cause.hostname || ''} ${err.cause.message || ''}`.trim()
                : '';
            console.error(
                `❌ [${item.unidade} - Tipo ${item.TipoMovimentacao}] Erro: ${err.message}`,
                causa ? `(Detalhe de rede: ${causa})` : ''
            );
            console.log('');
        }
    }
};

executarTesteApiRodoviaria();
