import mysql from "mysql2";
import dotenv from "dotenv";
dotenv.config();

// Use a connection pool for better concurrency and automatic reconnection.
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "estoque_db",
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_POOL_LIMIT, 10) || 10,
  queueLimit: 0,
  // avoid multipleStatements by default for security; if needed, enable explicitly via env
  multipleStatements: process.env.DB_ALLOW_MULTIPLE === 'true',
  charset: 'utf8mb4'
});

// Optional quick check that the pool can get a connection at startup
pool.getConnection((err, connection) => {
  if (err) {
    console.error('Erro ao conectar no MySQL (pool):', err.message);
  } else {
    console.log('✅ MySQL pool criado com sucesso');
    connection.release();
  }
});

export default pool;
