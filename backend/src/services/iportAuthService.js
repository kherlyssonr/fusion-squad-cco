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
 * Solicita um token de acesso no endpoint de autenticação da COPI/iPort
 * seguindo o Manual de Solicitação de Token oficial:
 *   - Header Authorization: Basic aVBvcnRTb2x1dGlvbnNfQXBpX1BhZHJhbzpzZWNyZXQ=
 *   - Header Content-Type: application/x-www-form-urlencoded
 *   - Body: grant_type=password & username=... & password=... & scope=offline_access
 *
 * @param {string} unidade - 'VM' | 'COPISI' | 'TIPA'
 * @param {boolean} forceRefresh - Se true, ignora o cache e solicita novo token
 * @returns {Promise<{ accessToken: string, refreshToken: string | null, tokenType: string, expiresIn: number | null, unidade: string, fromCache: boolean, authMode?: string }>}
 */
const obterToken = async (unidade = 'VM', forceRefresh = false) => {
    const chaveUnidade = String(unidade).toUpperCase();

    // Caso exista um token estático configurado para testes rápidos
    if (env.iport.staticToken && !forceRefresh) {
        return {
            accessToken: env.iport.staticToken,
            refreshToken: null,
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
            refreshToken: cached.refreshToken || null,
            tokenType: cached.tokenType,
            expiresIn: Math.round((cached.expiresAt - Date.now()) / 1000),
            unidade: chaveUnidade,
            fromCache: true,
            authMode: cached.authMode,
        };
    }

    const { username, password } = getCredenciaisUnidade(chaveUnidade);
    const basicHeaderValue = env.iport.oauth.basicAuth.startsWith('Basic ')
        ? env.iport.oauth.basicAuth
        : `Basic ${env.iport.oauth.basicAuth}`;

    // Estratégia principal conforme Manual de Solicitação de Token da iPort Solutions
    const estrategias = [
        {
            nome: 'manual_iport (Basic Header + password grant + offline_access)',
            build: () => {
                const p = new URLSearchParams();
                p.append('grant_type', env.iport.oauth.grantType || 'password');
                p.append('username', username);
                p.append('password', password);
                p.append('scope', env.iport.oauth.scope || 'offline_access');
                return {
                    params: p,
                    headers: { Authorization: basicHeaderValue },
                };
            },
        },
        {
            nome: 'password (client_id no body)',
            build: () => {
                const p = new URLSearchParams();
                p.append('grant_type', 'password');
                p.append('username', username);
                p.append('password', password);
                p.append('client_id', env.iport.oauth.clientId || 'iPortSolutions_Api_Padrao');
                p.append('client_secret', env.iport.oauth.clientSecret || 'secret');
                p.append('scope', env.iport.oauth.scope || 'offline_access');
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
                const refreshToken = res.data.refresh_token || null;

                tokenCache[chaveUnidade] = {
                    accessToken,
                    refreshToken,
                    tokenType,
                    expiresAt: Date.now() + expiresIn * 1000,
                    authMode: estrategia.nome,
                };

                return {
                    accessToken,
                    refreshToken,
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
