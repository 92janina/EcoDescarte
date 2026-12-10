import 'dotenv/config'
import mysql from 'mysql2/promise'

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Só habilita a busca da chave automaticamente para bancos no próprio computador.
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true' ||
    ['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST?.toLowerCase()),
  waitForConnections: true,
  connectionLimit: 10
})

export default pool