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
 * Executa uma tentativa de requisição POST ao endpoint /identity/connect/token.
 */
const requisitarTokenIdentity = async (formParams, extraHeaders = {}) => {
    const response = await fetch(env.iport.authUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Accept: 'application/json',
            ...extraHeaders,
        },
        body: formParams.toString(),
    });

    const rawText = await response.text();
    let data;
    try {
        data = JSON.parse(rawText);
    } catch {
        data = { raw: rawText };
    }

    return { ok: response.ok, status: response.status, statusText: response.statusText, data };
};

/**
 * Solicita um token de acesso no endpoint de autenticação da COPI/iPort.
 * Suporta tanto client_credentials (onde Username/Password da unidade atuam como client_id/client_secret)
 * quanto password grant (caso client_id seja informado no .env).
 *
 * @param {string} unidade - 'VM' | 'COPISI' | 'TIPA'
 * @param {boolean} forceRefresh - Se true, ignora o cache e solicita novo token
 * @returns {Promise<{ accessToken: string, tokenType: string, expiresIn: number | null, unidade: string, fromCache: boolean, authMode?: string }>}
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
            authMode: 'static_token',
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
            authMode: cached.authMode,
        };
    }

    const { username, password } = getCredenciaisUnidade(chaveUnidade);
    const basicAuth = Buffer.from(`${username}:${password}`).toString('base64');

    // Estratégias de autenticação IdentityServer (/identity/connect/token)
    const estrategias = [
        {
            nome: 'client_credentials (body)',
            build: () => {
                const p = new URLSearchParams();
                p.append('grant_type', 'client_credentials');
                p.append('client_id', env.iport.oauth.clientId || username);
                p.append('client_secret', env.iport.oauth.clientSecret || password);
                if (env.iport.oauth.scope) p.append('scope', env.iport.oauth.scope);
                return { params: p, headers: {} };
            },
        },
        {
            nome: 'client_credentials (Basic Auth)',
            build: () => {
                const p = new URLSearchParams();
                p.append('grant_type', 'client_credentials');
                if (env.iport.oauth.scope) p.append('scope', env.iport.oauth.scope);
                return {
                    params: p,
                    headers: { Authorization: `Basic ${basicAuth}` },
                };
            },
        },
        {
            nome: 'password (com client_id)',
            build: () => {
                const p = new URLSearchParams();
                p.append('grant_type', 'password');
                p.append('username', username);
                p.append('password', password);
                if (env.iport.oauth.clientId) p.append('client_id', env.iport.oauth.clientId);
                if (env.iport.oauth.clientSecret) p.append('client_secret', env.iport.oauth.clientSecret);
                if (env.iport.oauth.scope) p.append('scope', env.iport.oauth.scope);
                return { params: p, headers: {} };
            },
        },
    ];

    const errosTentativas = [];

    for (const estrategia of estrategias) {
        const { params, headers } = estrategia.build();
        const res = await requisitarTokenIdentity(params, headers);

        if (res.ok) {
            const accessToken = res.data.access_token || res.data.token || res.data.accessToken;
            if (accessToken) {
                const expiresIn = Number(res.data.expires_in) || 3600;
                const tokenType = res.data.token_type || 'Bearer';

                tokenCache[chaveUnidade] = {
                    accessToken,
                    tokenType,
                    expiresAt: Date.now() + expiresIn * 1000,
                    authMode: estrategia.nome,
                };

                return {
                    accessToken,
                    tokenType,
                    expiresIn,
                    unidade: chaveUnidade,
                    fromCache: false,
                    authMode: estrategia.nome,
                };
            }
        }

        const detalhe =
            res.data.error_description ||
            res.data.error ||
            res.data.MensagemRetorno ||
            res.statusText;
        errosTentativas.push(`[${estrategia.nome} -> HTTP ${res.status}: ${detalhe}]`);
    }

    throw new Error(
        `Falha na autenticação iPort para a unidade ${chaveUnidade}. Tentativas: ${errosTentativas.join(' | ')}`
    );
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
