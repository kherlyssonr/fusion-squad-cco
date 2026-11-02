const env = require('../config/env');

const UNIDADES_VALIDAS = ['VM', 'COPISI', 'TIPA'];

// Cache simples em memória por unidade para evitar gerar token a cada requisição
const tokenCache = {};

/**
 * Obtém as credenciais configuradas no .env para a unidade informada.
 * @param {string} unidade - 'VM' | 'COPISI' | 'TIPA'
 */
const getCredenciaisUnidade = (unidade = 'VM') => {
    const chave = String(unidade).toUpperCase();
    if (!UNIDADES_VALIDAS.includes(chave)) {
        throw new Error(
            `Unidade inválida: "${unidade}". As unidades permitidas são: ${UNIDADES_VALIDAS.join(', ')}.`
        );
    }

    const credenciais = env.iport.unidades[chave];
    if (!credenciais || !credenciais.username || !credenciais.password) {
        throw new Error(
            `Credenciais da unidade ${chave} não configuradas no arquivo .env (IPORT_${chave}_USERNAME / IPORT_${chave}_PASSWORD).`
        );
    }

    return { unidade: chave, ...credenciais };
};

/**
 * Solicita um token de acesso no endpoint de autenticação da COPI/iPort.
 * Suporta cache em memória até próximo da expiração.
 *
 * @param {string} unidade - 'VM' | 'COPISI' | 'TIPA'
 * @param {boolean} forceRefresh - Se true, ignora o cache e solicita novo token
 * @returns {Promise<{ accessToken: string, tokenType: string, expiresIn: number | null, unidade: string, fromCache: boolean }>}
 */
const obterToken = async (unidade = 'VM', forceRefresh = false) => {
    const chaveUnidade = String(unidade).toUpperCase();

    // Caso exista um token estático configurado para testes rápidos
    if (env.iport.staticToken && !forceRefresh) {
        return {
            accessToken: env.iport.staticToken,
            tokenType: 'Bearer',
            expiresIn: null,
            unidade: chaveUnidade,
            fromCache: true,
        };
    }

    // Verifica se há token válido em cache (com margem de segurança de 30s)
    const cached = tokenCache[chaveUnidade];
    if (!forceRefresh && cached && cached.expiresAt > Date.now() + 30000) {
        return {
            accessToken: cached.accessToken,
            tokenType: cached.tokenType,
            expiresIn: Math.round((cached.expiresAt - Date.now()) / 1000),
            unidade: chaveUnidade,
            fromCache: true,
        };
    }

    const { username, password } = getCredenciaisUnidade(chaveUnidade);

    const formParams = new URLSearchParams();
    formParams.append('grant_type', env.iport.oauth.grantType || 'password');
    formParams.append('username', username);
    formParams.append('password', password);

    if (env.iport.oauth.clientId) {
        formParams.append('client_id', env.iport.oauth.clientId);
    }
    if (env.iport.oauth.clientSecret) {
        formParams.append('client_secret', env.iport.oauth.clientSecret);
    }
    if (env.iport.oauth.scope) {
        formParams.append('scope', env.iport.oauth.scope);
    }

    const response = await fetch(env.iport.authUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Accept: 'application/json',
        },
        body: formParams.toString(),
    });

    let data;
    const rawText = await response.text();
    try {
        data = JSON.parse(rawText);
    } catch {
        data = { raw: rawText };
    }

    if (!response.ok) {
        const detalhe = data.error_description || data.error || data.MensagemRetorno || response.statusText;
        throw new Error(
            `Falha na autenticação iPort para a unidade ${chaveUnidade} (HTTP ${response.status}): ${detalhe}`
        );
    }

    const accessToken = data.access_token || data.token || data.accessToken;
    if (!accessToken) {
        throw new Error(
            `Resposta de autenticação da unidade ${chaveUnidade} não contém access_token.`
        );
    }

    const expiresIn = Number(data.expires_in) || 3600;
    const tokenType = data.token_type || 'Bearer';

    tokenCache[chaveUnidade] = {
        accessToken,
        tokenType,
        expiresAt: Date.now() + expiresIn * 1000,
    };

    return {
        accessToken,
        tokenType,
        expiresIn,
        unidade: chaveUnidade,
        fromCache: false,
    };
};

const limparCacheTokens = () => {
    Object.keys(tokenCache).forEach((key) => delete tokenCache[key]);
};

module.exports = {
    UNIDADES_VALIDAS,
    getCredenciaisUnidade,
    obterToken,
    limparCacheTokens,
};

