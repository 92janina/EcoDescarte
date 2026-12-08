import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import pool from './db.js'

const scrypt = promisify(scryptCallback)
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }

function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('JWT_SECRET precisa ter pelo menos 32 bytes.')
  }
  return secret
}

function signPart(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

export function makeToken(user) {
  const now = Math.floor(Date.now() / 1000)
  const header = signPart({ alg: 'HS256', typ: 'JWT' })
  const payload = signPart({ sub: String(user.id), iat: now, exp: now + 8 * 60 * 60 })
  const content = `${header}.${payload}`
  const signature = createHmac('sha256', getJwtSecret()).update(content).digest('base64url')
  return `${content}.${signature}`
}

export function verifyToken(token) {
  const parts = token.split('.')
  if (parts.length !== 3) return null

  try {
    const [headerPart, payloadPart, signaturePart] = parts
    const header = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8'))
    const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'))
    if (header.alg !== 'HS256' || typeof payload.sub !== 'string' || !Number.isFinite(payload.exp)) return null

    const expected = createHmac('sha256', getJwtSecret()).update(`${headerPart}.${payloadPart}`).digest()
    const received = Buffer.from(signaturePart, 'base64url')
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null
    if (payload.exp <= Math.floor(Date.now() / 1000)) return null
    return payload
  } catch {
    return null
  }
}

export async function hashPassword(password) {
  const salt = randomBytes(16)
  const derived = await scrypt(password, salt, 64, SCRYPT_OPTIONS)
  return `scrypt$16384$8$1$${salt.toString('base64url')}$${derived.toString('base64url')}`
}

export async function verifyPassword(password, storedHash) {
  try {
    const [algorithm, n, r, p, saltText, keyText] = storedHash.split('$')
    if (algorithm !== 'scrypt' || n !== '16384' || r !== '8' || p !== '1') return false
    const salt = Buffer.from(saltText, 'base64url')
    const expected = Buffer.from(keyText, 'base64url')
    if (salt.length !== 16 || expected.length !== 64) return false
    const actual = await scrypt(password, salt, expected.length, SCRYPT_OPTIONS)
    return timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

export async function requireAuth(req, res, next) {
  const authorization = req.get('authorization') || ''
  const match = authorization.match(/^Bearer\s+(.+)$/i)
  if (!match) return res.status(401).json({ mensagem: 'Faça login para continuar.' })

  const claims = verifyToken(match[1])
  if (!claims) return res.status(401).json({ mensagem: 'Sessão inválida ou expirada. Faça login novamente.' })

  try {
    const [rows] = await pool.execute(
      'SELECT id, nome, email, perfil FROM usuarios WHERE id = ?',
      [claims.sub]
    )
    if (!rows.length) return res.status(401).json({ mensagem: 'Usuário não encontrado.' })
    req.usuario = rows[0]
    return next()
  } catch (error) {
    console.error('Falha ao validar sessão:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível validar a sessão.' })
  }
}

export function requireAdmin(req, res, next) {
  if (req.usuario?.perfil !== 'admin') {
    return res.status(403).json({ mensagem: 'Esta ação é exclusiva de administradores.' })
  }
  return next()
}
