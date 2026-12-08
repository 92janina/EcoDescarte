import { Router } from 'express'
import pool from '../db.js'
import { requireAdmin, requireAuth } from '../auth.js'

const router = Router()
const selectPontos = `
  SELECT p.id, p.nome, p.cep, p.logradouro, p.numero, p.complemento,
         p.bairro, p.cidade, p.uf, p.latitude, p.longitude,
         p.horario_funcionamento, p.telefone, p.ativo, p.criado_em,
         GROUP_CONCAT(DISTINCT c.id ORDER BY c.id) AS categoria_ids,
         GROUP_CONCAT(DISTINCT c.nome ORDER BY c.nome SEPARATOR '||') AS materiais
  FROM pontos_coleta p
  LEFT JOIN ponto_materiais pm ON pm.ponto_id = p.id
  LEFT JOIN categorias_residuos c ON c.id = pm.categoria_id
`

function formatarPonto(row) {
  const { categoria_ids, materiais, ...ponto } = row
  const enderecoComplemento = ponto.complemento ? `, ${ponto.complemento}` : ''
  return {
    ...ponto,
    latitude: ponto.latitude == null ? null : Number(ponto.latitude),
    longitude: ponto.longitude == null ? null : Number(ponto.longitude),
    lat: ponto.latitude == null ? null : Number(ponto.latitude),
    lng: ponto.longitude == null ? null : Number(ponto.longitude),
    categoriaIds: categoria_ids ? categoria_ids.split(',').map(Number) : [],
    materiais: materiais ? materiais.split('||') : [],
    endereco: `${ponto.logradouro}, ${ponto.numero}${enderecoComplemento} - ${ponto.bairro}, ${ponto.cidade}/${ponto.uf}`,
    horario: ponto.horario_funcionamento || 'Horário não informado'
  }
}

function validarDados(body = {}) {
  const texto = (valor) => typeof valor === 'string' ? valor.trim() : ''
  const nome = texto(body.nome)
  const cep = texto(body.cep).replace(/\D/g, '')
  const logradouro = texto(body.logradouro)
  const numero = texto(body.numero) || 'S/N'
  const complemento = texto(body.complemento) || null
  const bairro = texto(body.bairro)
  const cidade = texto(body.cidade)
  const uf = texto(body.uf).toUpperCase()
  const horario = texto(body.horario ?? body.horario_funcionamento) || null
  const telefone = texto(body.telefone) || null
  const latText = texto(body.lat ?? body.latitude)
  const lngText = texto(body.lng ?? body.longitude)
  const idsRecebidos = body.materiaisIds ?? body.categoriaIds
  const categoriaIds = Array.isArray(idsRecebidos)
    ? [...new Set(idsRecebidos.map(Number))]
    : []

  if (nome.length < 2 || nome.length > 150) return { erro: 'Informe o nome do ponto (2 a 150 caracteres).' }
  if (!/^\d{8}$/.test(cep)) return { erro: 'Informe um CEP com 8 dígitos.' }
  if (!logradouro || logradouro.length > 150) return { erro: 'Informe um logradouro válido.' }
  if (numero.length > 20) return { erro: 'O número deve ter até 20 caracteres.' }
  if (complemento && complemento.length > 100) return { erro: 'O complemento deve ter até 100 caracteres.' }
  if (!bairro || bairro.length > 100 || !cidade || cidade.length > 100) return { erro: 'Informe bairro e cidade válidos.' }
  if (!/^[A-Z]{2}$/.test(uf)) return { erro: 'Informe uma UF com duas letras.' }
  if (horario && horario.length > 120) return { erro: 'O horário deve ter até 120 caracteres.' }
  if (telefone && telefone.length > 20) return { erro: 'O telefone deve ter até 20 caracteres.' }

  let latitude = null
  let longitude = null
  if (latText || lngText) {
    latitude = Number(latText)
    longitude = Number(lngText)
    if (!latText || !lngText || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      return { erro: 'Informe latitude e longitude válidas.' }
    }
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      return { erro: 'Informe latitude e longitude válidas.' }
    }
  }
  if (!categoriaIds.length || categoriaIds.some((id) => !Number.isInteger(id) || id <= 0)) {
    return { erro: 'Selecione pelo menos um material válido.' }
  }

  return {
    dados: {
      nome, cep: `${cep.slice(0, 5)}-${cep.slice(5)}`, logradouro, numero,
      complemento, bairro, cidade, uf, latitude, longitude,
      horario_funcionamento: horario, telefone, categoriaIds
    }
  }
}

async function validarCategorias(connection, categoriaIds) {
  const placeholders = categoriaIds.map(() => '?').join(',')
  const [rows] = await connection.execute(
    `SELECT id FROM categorias_residuos WHERE id IN (${placeholders})`,
    categoriaIds
  )
  return rows.length === categoriaIds.length
}

async function carregarPonto(id) {
  const [rows] = await pool.execute(`${selectPontos} WHERE p.id = ? GROUP BY p.id`, [id])
  return rows.length ? formatarPonto(rows[0]) : null
}

router.get('/', async (req, res) => {
  try {
    const where = ['p.ativo = TRUE']
    const params = []
    const categoriaId = Number(req.query.categoriaId)
    if (req.query.categoriaId && Number.isInteger(categoriaId) && categoriaId > 0) {
      where.push('EXISTS (SELECT 1 FROM ponto_materiais pmf WHERE pmf.ponto_id = p.id AND pmf.categoria_id = ?)')
      params.push(categoriaId)
    }
    const cidade = typeof req.query.cidade === 'string' ? req.query.cidade.trim() : ''
    if (cidade) { where.push('p.cidade LIKE ?'); params.push(`%${cidade}%`) }
    const uf = typeof req.query.uf === 'string' ? req.query.uf.trim().toUpperCase() : ''
    if (uf) { where.push('p.uf = ?'); params.push(uf) }
    const termo = typeof req.query.q === 'string' ? req.query.q.trim() : ''
    if (termo) {
      where.push('(p.nome LIKE ? OR p.logradouro LIKE ? OR p.bairro LIKE ? OR p.cidade LIKE ?)')
      params.push(...Array(4).fill(`%${termo}%`))
    }

    const [rows] = await pool.execute(
      `${selectPontos} WHERE ${where.join(' AND ')} GROUP BY p.id ORDER BY p.nome`,
      params
    )
    return res.json(rows.map(formatarPonto))
  } catch (error) {
    console.error('Falha ao listar pontos de coleta:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível listar os pontos de coleta.' })
  }
})

router.get('/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ mensagem: 'Identificador inválido.' })
  try {
    const [rows] = await pool.execute(`${selectPontos} WHERE p.id = ? AND p.ativo = TRUE GROUP BY p.id`, [id])
    if (!rows.length) return res.status(404).json({ mensagem: 'Ponto de coleta não encontrado.' })
    return res.json(formatarPonto(rows[0]))
  } catch (error) {
    console.error('Falha ao consultar ponto de coleta:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível consultar o ponto de coleta.' })
  }
})

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const validacao = validarDados(req.body)
  if (validacao.erro) return res.status(400).json({ mensagem: validacao.erro })
  const data = validacao.dados
  let connection
  try {
    connection = await pool.getConnection()
    await connection.beginTransaction()
    if (!(await validarCategorias(connection, data.categoriaIds))) {
      await connection.rollback()
      return res.status(400).json({ mensagem: 'Uma ou mais categorias informadas não existem.' })
    }
    const [result] = await connection.execute(
      `INSERT INTO pontos_coleta
       (nome, cep, logradouro, numero, complemento, bairro, cidade, uf, latitude, longitude, horario_funcionamento, telefone)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.nome, data.cep, data.logradouro, data.numero, data.complemento, data.bairro, data.cidade, data.uf,
        data.latitude, data.longitude, data.horario_funcionamento, data.telefone]
    )
    for (const categoriaId of data.categoriaIds) {
      await connection.execute('INSERT INTO ponto_materiais (ponto_id, categoria_id) VALUES (?, ?)', [result.insertId, categoriaId])
    }
    await connection.commit()
    const ponto = await carregarPonto(result.insertId)
    return res.status(201).json(ponto)
  } catch (error) {
    if (connection) await connection.rollback()
    console.error('Falha ao cadastrar ponto de coleta:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível cadastrar o ponto de coleta.' })
  } finally {
    connection?.release()
  }
})

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ mensagem: 'Identificador inválido.' })
  const validacao = validarDados(req.body)
  if (validacao.erro) return res.status(400).json({ mensagem: validacao.erro })
  const data = validacao.dados
  let connection
  try {
    connection = await pool.getConnection()
    await connection.beginTransaction()
    const [existentes] = await connection.execute('SELECT id FROM pontos_coleta WHERE id = ? AND ativo = TRUE FOR UPDATE', [id])
    if (!existentes.length) {
      await connection.rollback()
      return res.status(404).json({ mensagem: 'Ponto de coleta não encontrado.' })
    }
    if (!(await validarCategorias(connection, data.categoriaIds))) {
      await connection.rollback()
      return res.status(400).json({ mensagem: 'Uma ou mais categorias informadas não existem.' })
    }
    await connection.execute(
      `UPDATE pontos_coleta SET nome=?, cep=?, logradouro=?, numero=?, complemento=?, bairro=?, cidade=?, uf=?,
       latitude=?, longitude=?, horario_funcionamento=?, telefone=? WHERE id=?`,
      [data.nome, data.cep, data.logradouro, data.numero, data.complemento, data.bairro, data.cidade, data.uf,
        data.latitude, data.longitude, data.horario_funcionamento, data.telefone, id]
    )
    await connection.execute('DELETE FROM ponto_materiais WHERE ponto_id = ?', [id])
    for (const categoriaId of data.categoriaIds) {
      await connection.execute('INSERT INTO ponto_materiais (ponto_id, categoria_id) VALUES (?, ?)', [id, categoriaId])
    }
    await connection.commit()
    return res.json(await carregarPonto(id))
  } catch (error) {
    if (connection) await connection.rollback()
    console.error('Falha ao atualizar ponto de coleta:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível atualizar o ponto de coleta.' })
  } finally {
    connection?.release()
  }
})

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ mensagem: 'Identificador inválido.' })
  try {
    const [result] = await pool.execute(
      'UPDATE pontos_coleta SET ativo = FALSE WHERE id = ? AND ativo = TRUE',
      [id]
    )
    if (!result.affectedRows) return res.status(404).json({ mensagem: 'Ponto não encontrado ou já inativo.' })
    return res.status(204).end()
  } catch (error) {
    console.error('Falha ao desativar ponto de coleta:', error.message)
    return res.status(500).json({ mensagem: 'Não foi possível remover o ponto de coleta.' })
  }
})

export default router
