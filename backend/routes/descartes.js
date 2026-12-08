import { Router } from 'express'
import pool from '../db.js'
import { requireAuth } from '../auth.js'

const router = Router()
router.use(requireAuth)

function dataValida(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  const parsed = new Date(`${valor}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== valor) return false
  const hojeNoBrasil = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())
  return valor <= hojeNoBrasil
}

const selectHistorico = `
  SELECT r.id, r.categoria_id, c.nome AS categoria, r.ponto_id,
         CONCAT(p.nome, ' - ', p.logradouro, ', ', p.numero, ' - ', p.bairro, ', ', p.cidade, '/', p.uf) AS ponto,
         r.quantidade_estimada AS quantidade, r.quantidade_estimada,
         DATE_FORMAT(r.data_descarte, '%Y-%m-%d') AS data,
         DATE_FORMAT(r.data_descarte, '%Y-%m-%d') AS data_descarte,
         r.observacao, r.criado_em
  FROM registros_descarte r
  JOIN categorias_residuos c ON c.id = r.categoria_id
  JOIN pontos_coleta p ON p.id = r.ponto_id
`

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `${selectHistorico} WHERE r.usuario_id = ? ORDER BY r.data_descarte DESC, r.id DESC`,
      [req.usuario.id]
    )
    return res.json(rows)
  } catch (error) {
    console.error('Falha ao listar descartes:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível carregar o histórico de descartes.' })
  }
})

router.post('/', async (req, res) => {
  const pontoId = Number(req.body?.ponto_id)
  const categoriaId = Number(req.body?.categoria_id)
  const quantidade = typeof req.body?.quantidade === 'string'
    ? req.body.quantidade.trim()
    : typeof req.body?.quantidade_estimada === 'string'
      ? req.body.quantidade_estimada.trim()
      : ''
  const data = req.body?.data ?? req.body?.data_descarte
  const observacao = typeof req.body?.observacao === 'string' ? req.body.observacao.trim() : ''

  if (!Number.isInteger(pontoId) || pontoId <= 0 || !Number.isInteger(categoriaId) || categoriaId <= 0) {
    return res.status(400).json({ mensagem: 'Selecione uma categoria e um ponto válidos.' })
  }
  if (!quantidade || quantidade.length > 60) {
    return res.status(400).json({ mensagem: 'A quantidade deve ter de 1 a 60 caracteres.' })
  }
  if (!dataValida(data)) return res.status(400).json({ mensagem: 'Informe uma data válida, que não seja futura.' })
  if (observacao.length > 250) return res.status(400).json({ mensagem: 'A observação deve ter até 250 caracteres.' })

  try {
    const [compatibilidade] = await pool.execute(
      `SELECT 1 FROM ponto_materiais pm
       JOIN pontos_coleta p ON p.id = pm.ponto_id
       WHERE pm.ponto_id = ? AND pm.categoria_id = ? AND p.ativo = TRUE`,
      [pontoId, categoriaId]
    )
    if (!compatibilidade.length) {
      return res.status(400).json({ mensagem: 'O ponto selecionado não está ativo ou não recebe essa categoria.' })
    }

    const [result] = await pool.execute(
      `INSERT INTO registros_descarte
       (usuario_id, ponto_id, categoria_id, quantidade_estimada, data_descarte, observacao)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.usuario.id, pontoId, categoriaId, quantidade, data, observacao || null]
    )
    const [rows] = await pool.execute(
      `${selectHistorico} WHERE r.id = ? AND r.usuario_id = ?`,
      [result.insertId, req.usuario.id]
    )
    return res.status(201).json(rows[0])
  } catch (error) {
    console.error('Falha ao registrar descarte:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível registrar o descarte.' })
  }
})

router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ mensagem: 'Identificador inválido.' })
  try {
    const [result] = await pool.execute(
      'DELETE FROM registros_descarte WHERE id = ? AND usuario_id = ?',
      [id, req.usuario.id]
    )
    if (!result.affectedRows) return res.status(404).json({ mensagem: 'Registro não encontrado.' })
    return res.status(204).end()
  } catch (error) {
    console.error('Falha ao excluir descarte:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível excluir o registro.' })
  }
})

export default router
