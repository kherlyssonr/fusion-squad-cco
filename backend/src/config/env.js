const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
    db: {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'fusion_cco',
    },
    iport: {
        authUrl:
            process.env.IPORT_AUTH_URL ||
            'https://hml-autenticacao.copiporto.com.br/identity/connect/token',
        endpoints: {
            movimentacaoRodoviaria:
                process.env.IPORT_API_RODOVIARIA_URL ||
                'https://hml-api.copiporto.com.br/IntegracaoMovimentacaoRodoviaria',
            transferenciaBoxes:
                process.env.IPORT_API_BOXES_URL ||
                'https://hml-api.copiporto.com.br/IntegracaoTransferenciaBoxes',
            bateladas:
                process.env.IPORT_API_BATELADAS_URL ||
                'https://hml-api.copiporto.com.br/IntegracaoBateladas',
        },
        oauth: {
            grantType: process.env.IPORT_GRANT_TYPE || 'password',
            basicAuth:
                process.env.IPORT_BASIC_AUTH ||
                'aVBvcnRTb2x1dGlvbnNfQXBpX1BhZHJhbzpzZWNyZXQ=',
            clientId: process.env.IPORT_CLIENT_ID || 'iPortSolutions_Api_Padrao',
            clientSecret: process.env.IPORT_CLIENT_SECRET || 'secret',
            scope: process.env.IPORT_SCOPE || 'offline_access',
        },
        staticToken: process.env.IPORT_STATIC_TOKEN || '',
        unidades: {
            VM: {
                username: process.env.IPORT_VM_USERNAME || '',
                password: process.env.IPORT_VM_PASSWORD || '',
            },
            COPISI: {
                username: process.env.IPORT_COPISI_USERNAME || '',
                password: process.env.IPORT_COPISI_PASSWORD || '',
            },
            TIPA: {
                username: process.env.IPORT_TIPA_USERNAME || '',
                password: process.env.IPORT_TIPA_PASSWORD || '',
            },
        },
    },
};
