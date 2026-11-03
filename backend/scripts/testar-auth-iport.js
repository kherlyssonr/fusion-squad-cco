const env = require('../src/config/env');
const { UNIDADES_VALIDAS, obterToken } = require('../src/services/iportAuthService');

const executarTesteAutenticacao = async () => {
    console.log('==============================================================');
    console.log(' TESTE DE AUTENTICAÇÃO — AMBIENTE DE HOMOLOGAÇÃO iPORT (COPI)');
    console.log('==============================================================');
    console.log(`URL de Token: ${env.iport.authUrl}`);
    console.log(`Grant Type:   ${env.iport.oauth.grantType}`);
    console.log('--------------------------------------------------------------\n');

    const unidadesConfiguradas = UNIDADES_VALIDAS.filter((u) => {
        const cred = env.iport.unidades[u];
        return Boolean(cred && cred.username && cred.password);
    });

    if (unidadesConfiguradas.length === 0 && !env.iport.staticToken) {
        console.log('⚠️  Nenhuma credencial preenchida no arquivo backend/.env!');
        console.log('Para testar a geração real de token:');
        console.log('1. Abra o arquivo backend/.env');
        console.log('2. Preencha pelo menos uma unidade (ex: IPORT_VM_USERNAME e IPORT_VM_PASSWORD)');
        console.log('3. Execute novamente: npm run test:auth\n');
        process.exit(1);
    }

    let sucessos = 0;

    for (const unidade of UNIDADES_VALIDAS) {
        const cred = env.iport.unidades[unidade];
        if (!cred || !cred.username || !cred.password) {
            console.log(`⏭️  [${unidade}] Ignorada (credenciais não preenchidas no .env)`);
            continue;
        }

        console.log(`🔄 [${unidade}] Solicitando token para o usuário "${cred.username.slice(0, 4)}***"...`);
        try {
            const resultado = await obterToken(unidade, true);
            sucessos++;
            console.log(`✅ [${unidade}] SUCESSO!`);
            console.log(`   • Tipo do Token: ${resultado.tokenType}`);
            console.log(`   • Expira em:     ${resultado.expiresIn} segundos`);
            console.log(`   • Preview:       ${resultado.accessToken.slice(0, 15)}...[oculto]\n`);
        } catch (error) {
            console.error(`❌ [${unidade}] FALHA NA AUTENTICAÇÃO:`);
            console.error(`   • Detalhe: ${error.message}\n`);
        }
    }

    console.log('==============================================================');
    console.log(` Resultado Final: ${sucessos} unidade(s) autenticada(s) com sucesso.`);
    console.log('==============================================================');

    if (sucessos === 0) {
        process.exit(1);
    }
};

executarTesteAutenticacao();

