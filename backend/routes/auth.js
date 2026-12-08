import { Router } from 'express'
import pool from '../db.js'
import { hashPassword, makeToken, requireAuth, verifyPassword } from '../auth.js'

const router = Router()
const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

router.post('/register', async (req, res) => {
  const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : ''
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const senha = typeof req.body?.senha === 'string' ? req.body.senha : ''

  if (nome.length < 2 || nome.length > 120) {
    return res.status(400).json({ mensagem: 'Informe um nome com 2 a 120 caracteres.' })
  }
  if (email.length > 150 || !emailValido.test(email)) {
    return res.status(400).json({ mensagem: 'Informe um e-mail válido.' })
  }
  if (senha.length < 6 || Buffer.byteLength(senha, 'utf8') > 128) {
    return res.status(400).json({ mensagem: 'A senha deve ter pelo menos 6 caracteres e até 128 bytes.' })
  }

  try {
    const senhaHash = await hashPassword(senha)
    const [result] = await pool.execute(
      'INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES (?, ?, ?, ?)',
      [nome, email, senhaHash, 'cidadao']
    )
    const usuario = { id: result.insertId, nome, email, perfil: 'cidadao' }
    return res.status(201).json({ usuario, token: makeToken(usuario) })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ mensagem: 'Este e-mail já está cadastrado.' })
    }
    console.error('Falha ao cadastrar usuário:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível criar a conta.' })
  }
})

router.post('/login', async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const senha = typeof req.body?.senha === 'string' ? req.body.senha : ''
  if (!emailValido.test(email) || !senha) {
    return res.status(400).json({ mensagem: 'Informe um e-mail e uma senha válidos.' })
  }

  try {
    const [rows] = await pool.execute(
      'SELECT id, nome, email, senha_hash, perfil FROM usuarios WHERE email = ?',
      [email]
    )
    if (!rows.length || !(await verifyPassword(senha, rows[0].senha_hash))) {
      return res.status(401).json({ mensagem: 'E-mail ou senha incorretos.' })
    }

    const { senha_hash, ...usuario } = rows[0]
    return res.json({ usuario, token: makeToken(usuario) })
  } catch (error) {
    console.error('Falha ao autenticar usuário:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível entrar na conta.' })
  }
})

router.get('/me', requireAuth, (req, res) => res.json({ usuario: req.usuario }))

export default router
