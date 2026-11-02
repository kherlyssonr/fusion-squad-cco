const mysql = require('mysql2/promise');
const env = require('./env');

const pool = mysql.createPool({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
});

/**
 * Testa a conexão com o banco de dados MySQL.
 * @returns {Promise<{ connected: boolean, error?: string }>}
 */
const testConnection = async () => {
    try {
        const connection = await pool.getConnection();
        await connection.ping();
        connection.release();
        return { connected: true };
    } catch (error) {
        return {
            connected: false,
            error: error.message,
        };
    }
};

module.exports = {
    pool,
    testConnection,
};

