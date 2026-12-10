import express from 'express'
import pool from './db.js'
import authRouter from './routes/auth.js'
import descartesRouter from './routes/descartes.js'
import dashboardRouter from './routes/dashboard.js'
import categoriasRouter from './routes/categorias.js'
import pontosRouter from './routes/pontos.js'

const app = express()
const portValue = process.env.PORT?.trim() || '3000'
const port = Number(portValue)
if (!Number.isInteger(port) || port < 0 || port >= 65536) {
  throw new Error('PORT deve ser um número entre 0 e 65535. Confira backend/.env.')
}
const allowedOrigins = new Set(
  (process.env.FRONTEND_ORIGINS || 'http://localhost:5173,http://localhost:5174').split(',').map((origin) => origin.trim())
)

app.disable('x-powered-by')
app.use((req, res, next) => {
  const origin = req.headers.origin
  if (origin && !allowedOrigins.has(origin)) {
    return res.status(403).json({ mensagem: 'Origem não permitida.' })
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  return next()
})
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', mensagem: 'API EcoDescarte no ar' })
})

app.get('/api/health/db', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 AS ok')
    res.json({ status: 'ok', banco: rows[0].ok === 1 ? 'conectado' : 'erro' })
  } catch (error) {
    console.error('Falha ao consultar o MySQL:', error.message)
    res.status(500).json({ status: 'erro', mensagem: 'Não foi possível consultar o MySQL.' })
  }
})

app.use('/api/auth', authRouter)
app.use('/api/pontos', pontosRouter)
app.use('/api/descartes', descartesRouter)
app.use('/api/admin', dashboardRouter)
app.use('/api/categorias', categoriasRouter)

app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`)
})
