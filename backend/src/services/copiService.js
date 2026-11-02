const env = require('../config/env');

/**
 * Serviço responsável pela integração com as APIs da COPI.
 */
const fetchFromCopi = async (endpoint, options = {}) => {
    if (!env.copi.apiUrl) {
        throw new Error('COPI_API_URL não está configurada nas variáveis de ambiente.');
    }

    const baseUrl = env.copi.apiUrl.replace(/\/+$/, '');
    const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${baseUrl}${path}`;

    const headers = {
        'Content-Type': 'application/json',
        ...(env.copi.apiToken ? { Authorization: `Bearer ${env.copi.apiToken}` } : {}),
        ...options.headers,
    };

    const response = await fetch(url, {
        ...options,
        headers,
    });

    if (!response.ok) {
        throw new Error(`Erro na API da COPI (${response.status}): ${response.statusText}`);
    }

    return response.json();
};

module.exports = {
    fetchFromCopi,
};

