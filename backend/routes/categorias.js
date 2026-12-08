import { Router } from 'express'
import pool from '../db.js'
import { requireAdmin, requireAuth } from '../auth.js'

const router = Router()
const iconesPermitidos = new Set([
  'papel', 'vidro', 'plastico', 'metal', 'quimico', 'textil',
  'pilhas', 'lampadas', 'eletronicos', 'oleo', 'organico', 'misto'
])

function validarCategoria(body = {}) {
  const texto = (value) => typeof value === 'string' ? value.trim() : ''
  const nome = texto(body.nome)
  const descricao = texto(body.descricao)
  const orientacao = texto(body.dica ?? body.orientacao_descarte)
  const icone = texto(body.icone) || 'plastico'
  const cor = texto(body.cor) || '#059669'
  const borda = texto(body.borda) || '#10b981'

  if (nome.length < 2 || nome.length > 100) return { erro: 'O nome deve ter de 2 a 100 caracteres.' }
  if (!descricao) return { erro: 'Informe a descrição da categoria.' }
  if (!orientacao) return { erro: 'Informe a orientação de descarte.' }
  if (!iconesPermitidos.has(icone)) return { erro: 'O ícone informado não é válido.' }
  if (!/^#[0-9a-fA-F]{6}$/.test(cor) || !/^#[0-9a-fA-F]{6}$/.test(borda)) {
    return { erro: 'Informe cores válidas no formato hexadecimal.' }
  }
  return { dados: { nome, descricao, orientacao_descarte: orientacao, icone, cor, borda } }
}

function apresentarCategoria(row) {
  return { ...row, dica: row.orientacao_descarte }
}

router.get('/', async (req, res) => {
  try {
    const termo = typeof req.query.q === 'string' ? req.query.q.trim() : ''
    const [rows] = await pool.execute(
      `SELECT id, nome, descricao, orientacao_descarte, icone, cor, borda
       FROM categorias_residuos
       WHERE (? = '' OR nome LIKE ? OR descricao LIKE ?)
       ORDER BY nome`,
      [termo, `%${termo}%`, `%${termo}%`]
    )
    return res.json(rows.map(apresentarCategoria))
  } catch (error) {
    console.error('Falha ao listar categorias:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível listar as categorias.' })
  }
})

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const validacao = validarCategoria(req.body)
  if (validacao.erro) return res.status(400).json({ mensagem: validacao.erro })
  const data = validacao.dados
  try {
    const [result] = await pool.execute(
      `INSERT INTO categorias_residuos (nome, descricao, orientacao_descarte, icone, cor, borda)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.nome, data.descricao, data.orientacao_descarte, data.icone, data.cor, data.borda]
    )
    return res.status(201).json(apresentarCategoria({ id: result.insertId, ...data }))
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ mensagem: 'Já existe uma categoria com esse nome.' })
    console.error('Falha ao cadastrar categoria:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível cadastrar a categoria.' })
  }
})

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ mensagem: 'Identificador inválido.' })
  const validacao = validarCategoria(req.body)
  if (validacao.erro) return res.status(400).json({ mensagem: validacao.erro })
  const data = validacao.dados
  try {
    const [result] = await pool.execute(
      `UPDATE categorias_residuos
       SET nome=?, descricao=?, orientacao_descarte=?, icone=?, cor=?, borda=?
       WHERE id=?`,
      [data.nome, data.descricao, data.orientacao_descarte, data.icone, data.cor, data.borda, id]
    )
    if (!result.affectedRows) {
      const [rows] = await pool.execute('SELECT id FROM categorias_residuos WHERE id = ?', [id])
      if (!rows.length) return res.status(404).json({ mensagem: 'Categoria não encontrada.' })
    }
    return res.json(apresentarCategoria({ id, ...data }))
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ mensagem: 'Já existe outra categoria com esse nome.' })
    console.error('Falha ao atualizar categoria:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível atualizar a categoria.' })
  }
})

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ mensagem: 'Identificador inválido.' })
  try {
    const [rows] = await pool.execute('SELECT nome FROM categorias_residuos WHERE id = ?', [id])
    if (!rows.length) return res.status(404).json({ mensagem: 'Categoria não encontrada.' })

    const [[vinculos]] = await pool.execute(
      `SELECT
         EXISTS(SELECT 1 FROM ponto_materiais WHERE categoria_id = ?) AS usada_em_pontos,
         EXISTS(SELECT 1 FROM registros_descarte WHERE categoria_id = ?) AS usada_em_descartes`,
      [id, id]
    )
    if (vinculos.usada_em_pontos || vinculos.usada_em_descartes) {
      return res.status(409).json({ mensagem: `Não é possível excluir "${rows[0].nome}" porque ela está vinculada a pontos ou descartes.` })
    }

    await pool.execute('DELETE FROM categorias_residuos WHERE id = ?', [id])
    return res.status(204).end()
  } catch (error) {
    console.error('Falha ao excluir categoria:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível excluir a categoria.' })
  }
})

export default router
