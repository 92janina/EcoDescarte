import { Router } from 'express'
import pool from '../db.js'
import { requireAdmin, requireAuth } from '../auth.js'

const router = Router()
router.use(requireAuth, requireAdmin)

router.get('/dashboard', async (req, res) => {
  try {
    const [[totaisBanco]] = await pool.execute(`
      SELECT
        (SELECT COUNT(*) FROM pontos_coleta WHERE ativo = TRUE) AS pontos,
        (SELECT COUNT(*) FROM categorias_residuos) AS categorias,
        (SELECT COUNT(*) FROM usuarios WHERE perfil = 'cidadao') AS cidadaos,
        (SELECT COUNT(*) FROM registros_descarte) AS descartes
    `)
    const [categorias] = await pool.execute(`
      SELECT c.id AS categoria_id, c.nome, c.icone, c.borda AS cor,
             COUNT(r.id) AS quantidade
      FROM categorias_residuos c
      LEFT JOIN registros_descarte r ON r.categoria_id = c.id
      GROUP BY c.id, c.nome, c.icone, c.borda
      ORDER BY quantidade DESC, c.nome
    `)
    const totalDescartes = Number(totaisBanco.descartes)
    const distribuicaoPorCategoria = categorias.map((categoria) => {
      const quantidade = Number(categoria.quantidade)
      return {
        ...categoria,
        quantidade,
        percentual: totalDescartes ? Math.round((quantidade / totalDescartes) * 100) : 0
      }
    })

    return res.json({
      totais: {
        pontos: Number(totaisBanco.pontos),
        categorias: Number(totaisBanco.categorias),
        cidadaos: Number(totaisBanco.cidadaos),
        descartes: totalDescartes
      },
      distribuicaoPorCategoria
    })
  } catch (error) {
    console.error('Falha ao montar dashboard:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível carregar os indicadores.' })
  }
})

export default router
