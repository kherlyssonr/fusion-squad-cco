const iportAuthService = require('./iportAuthService');
const movimentacaoService = require('./movimentacaoService');

module.exports = {
    ...iportAuthService,
    ...movimentacaoService,
};
