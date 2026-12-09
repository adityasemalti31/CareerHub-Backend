const mysql = require("mysql2/promise");
const env = require("./env");

function buildPoolConfig(includeDatabase = true) {
  const config = {
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    waitForConnections: true,
    connectionLimit: env.db.connectionLimit,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    charset: "utf8mb4",
    multipleStatements: false,
  };

  if (includeDatabase) {
    config.database = env.db.database;
  }

  if (env.db.ssl) {
    config.ssl = {
      rejectUnauthorized: env.db.sslRejectUnauthorized,
    };
  }

  return config;
}

const pool = mysql.createPool(buildPoolConfig(true));

async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

async function withTransaction(callback) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function testConnection() {
  await pool.query("SELECT 1 AS ok");
}

async function closePool() {
  await pool.end();
}

module.exports = {
  pool,
  query,
  withTransaction,
  testConnection,
  closePool,
  buildPoolConfig,
};
