const mysql = require('mysql2/promise');

const host = process.env.DB_HOST || 'localhost';
const port = Number(process.env.DB_PORT) || 3306;
const user = process.env.DB_USER || 'root';
const password = process.env.DB_PASSWORD || 'alumni_pass';
const database = process.env.DB_NAME || 'alumni_db';

// Enable TLS/SSL automatically for TiDB Cloud or whenever DB_SSL=true
const useSSL =
  String(process.env.DB_SSL || '').toLowerCase() === 'true' ||
  host.includes('tidbcloud.com');

const sslConfig = useSSL
  ? {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: String(process.env.DB_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false'
    }
  : undefined;

const baseConfig = {
  host,
  port,
  user,
  password,
  waitForConnections: true,
  connectionLimit: 10,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  ...(sslConfig ? { ssl: sslConfig } : {})
};

const pool = mysql.createPool({
  ...baseConfig,
  database
});

/**
 * Ensures the target database exists (especially helpful for fresh TiDB Cloud Serverless clusters).
 */
async function ensureDatabaseExists() {
  const safeDbName = database.replace(/[^a-zA-Z0-9_]/g, '');
  if (!safeDbName) return;

  const bootstrapConn = await mysql.createConnection(baseConfig);
  try {
    await bootstrapConn.query(`CREATE DATABASE IF NOT EXISTS \`${safeDbName}\``);
  } finally {
    await bootstrapConn.end();
  }
}

pool.ensureDatabaseExists = ensureDatabaseExists;
pool.dbMeta = { host, port, database, ssl: useSSL };

module.exports = pool;
