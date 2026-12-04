const STORAGE_KEY = 'ecodescarte_categorias'

export const ICONES_DISPONIVEIS = [
  { id: 'papel', rotulo: 'Papel' },
  { id: 'vidro', rotulo: 'Vidro' },
  { id: 'plastico', rotulo: 'Plástico' },
  { id: 'metal', rotulo: 'Metal' },
  { id: 'quimico', rotulo: 'Químico' },
  { id: 'textil', rotulo: 'Têxtil' },
  { id: 'pilhas', rotulo: 'Bateria' },
  { id: 'lampadas', rotulo: 'Lâmpada' },
  { id: 'eletronicos', rotulo: 'Eletrônicos' },
  { id: 'oleo', rotulo: 'Galão / Óleo' },
  { id: 'organico', rotulo: 'Orgânico' },
  { id: 'misto', rotulo: 'Misto' }
]

const MAPA_ICONES_LEGADO = {
  '💻': 'eletronicos',
  '🔋': 'pilhas',
  '🛢️': 'oleo',
  '🍾': 'vidro',
  '♻️': 'plastico',
  '📦': 'papel'
}

const MAPA_CORES_LEGADO = {
  '#e0f2fe': { cor: '#9333ea', borda: '#a855f7' },
  '#fef3c7': { cor: '#65a30d', borda: '#84cc16' },
  '#ffedd5': { cor: '#92400e', borda: '#b45309' },
  '#dcfce7': { cor: '#059669', borda: '#10b981' },
  '#fee2e2': { cor: '#ea580c', borda: '#f97316' },
  '#dbeafe': { cor: '#0284c7', borda: '#0ea5e9' }
}

const CATEGORIAS_INICIAIS = [
  {
    id: 1,
    nome: 'Eletrônicos',
    icone: 'eletronicos',
    cor: '#9333ea',
    borda: '#a855f7',
    descricao: 'Celulares, carregadores, computadores, cabos e pequenos eletrodomésticos.',
    dica: 'Apague seus dados pessoais antes de descartar e nunca jogue no lixo comum.'
  },
  {
    id: 2,
    nome: 'Pilhas e Baterias',
    icone: 'pilhas',
    cor: '#65a30d',
    borda: '#84cc16',
    descricao: 'Pilhas alcalinas, baterias de celular, notebook e baterias recarregáveis.',
    dica: 'Isole os polos com fita adesiva para evitar curto-circuito e vazamento de metais pesados.'
  },
  {
    id: 3,
    nome: 'Óleo de Cozinha',
    icone: 'oleo',
    cor: '#92400e',
    borda: '#b45309',
    descricao: 'Óleo vegetal usado em frituras (soja, girassol, canola, azeite).',
    dica: 'Espere esfriar, coe e armazene em garrafa PET bem fechada antes de levar ao ponto de coleta.'
  },
  {
    id: 4,
    nome: 'Vidro',
    icone: 'vidro',
    cor: '#059669',
    borda: '#10b981',
    descricao: 'Garrafas, potes de conserva e frascos de vidro limpos.',
    dica: 'Lave os potes para retirar restos de alimento. Se estiver quebrado, embrulhe em papelão ou jornal.'
  },
  {
    id: 5,
    nome: 'Plástico',
    icone: 'plastico',
    cor: '#ea580c',
    borda: '#f97316',
    descricao: 'Garrafas PET, embalagens de produtos de limpeza, potes e sacolas.',
    dica: 'Faça uma limpeza rápida para tirar excessos de comida e amasse as garrafas para reduzir volume.'
  },
  {
    id: 6,
    nome: 'Papel e Papelão',
    icone: 'papel',
    cor: '#0284c7',
    borda: '#0ea5e9',
    descricao: 'Caixas de papelão, jornais, revistas, cadernos e folhas de escritório.',
    dica: 'Mantenha o papel seco e sem gordura (caixas de pizza engorduradas não vão para a reciclagem).'
  }
]

function normalizarCategoria(cat) {
  const iconeNormalizado = MAPA_ICONES_LEGADO[cat.icone] || cat.icone || 'plastico'
  const corMigrada = MAPA_CORES_LEGADO[cat.cor]

  return {
    id: cat.id,
    nome: (cat.nome || '').trim(),
    icone: iconeNormalizado,
    cor: corMigrada ? corMigrada.cor : cat.cor || '#059669',
    borda: corMigrada ? corMigrada.borda : cat.borda || '#10b981',
    descricao: (cat.descricao || '').trim(),
    dica: (cat.dica || cat.orientacao || '').trim()
  }
}

function inicializarStorage() {
  const salvo = localStorage.getItem(STORAGE_KEY)
  if (salvo === null) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(CATEGORIAS_INICIAIS))
    return CATEGORIAS_INICIAIS.map(normalizarCategoria)
  }
  try {
    const lista = JSON.parse(salvo)
    if (!Array.isArray(lista)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(CATEGORIAS_INICIAIS))
      return CATEGORIAS_INICIAIS.map(normalizarCategoria)
    }
    return lista.map(normalizarCategoria)
  } catch {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(CATEGORIAS_INICIAIS))
    return CATEGORIAS_INICIAIS.map(normalizarCategoria)
  }
}

export async function listarCategorias() {
  // Futuro backend: const { data } = await api.get('/categorias'); return data
  return inicializarStorage()
}

export async function criarCategoria(dados) {
  // Futuro backend: const { data } = await api.post('/categorias', dados); return data
  const categorias = inicializarStorage()
  const nomeLimpo = (dados.nome || '').trim()

  if (!nomeLimpo) {
    throw new Error('O nome da categoria é obrigatório.')
  }

  const jaExiste = categorias.some(
    (c) => c.nome.toLowerCase() === nomeLimpo.toLowerCase()
  )
  if (jaExiste) {
    throw new Error('Já existe uma categoria cadastrada com esse nome.')
  }

  const nova = normalizarCategoria({
    id: Date.now(),
    nome: nomeLimpo,
    icone: dados.icone || 'plastico',
    cor: dados.cor || '#059669',
    borda: dados.borda || '#10b981',
    descricao: dados.descricao || '',
    dica: dados.dica || ''
  })

  categorias.push(nova)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(categorias))
  return nova
}

export async function atualizarCategoria(id, dados) {
  // Futuro backend: const { data } = await api.put(`/categorias/${id}`, dados); return data
  const categorias = inicializarStorage()
  const indice = categorias.findIndex((c) => c.id === id)

  if (indice === -1) {
    throw new Error('Categoria não encontrada.')
  }

  const atual = categorias[indice]
  const nomeLimpo = (dados.nome ?? atual.nome).trim()

  if (!nomeLimpo) {
    throw new Error('O nome da categoria é obrigatório.')
  }

  const duplicada = categorias.some(
    (c) => c.id !== id && c.nome.toLowerCase() === nomeLimpo.toLowerCase()
  )
  if (duplicada) {
    throw new Error('Já existe outra categoria com esse nome.')
  }

  const atualizada = normalizarCategoria({
    ...atual,
    ...dados,
    id: atual.id,
    nome: nomeLimpo
  })

  categorias[indice] = atualizada
  localStorage.setItem(STORAGE_KEY, JSON.stringify(categorias))
  return atualizada
}

export async function excluirCategoria(id) {
  // Futuro backend: await api.delete(`/categorias/${id}`)
  const categorias = inicializarStorage()
  const alvo = categorias.find((c) => c.id === id)

  if (!alvo) {
    throw new Error('Categoria não encontrada.')
  }

  const pontosSalvos = JSON.parse(localStorage.getItem('ecodescarte_pontos') || '[]')
  const emUsoNosPontos =
    Array.isArray(pontosSalvos) &&
    pontosSalvos.some(
      (p) =>
        (Array.isArray(p.materiaisIds) && p.materiaisIds.includes(id)) ||
        (Array.isArray(p.materiais) && p.materiais.includes(alvo.nome))
    )

  const historicoSalvo = JSON.parse(localStorage.getItem('ecodescarte_historico') || '[]')
  const emUsoNoHistorico =
    Array.isArray(historicoSalvo) &&
    historicoSalvo.some((d) => d.categoria_id === id || d.categoria === alvo.nome)

  if (emUsoNosPontos || emUsoNoHistorico) {
    throw new Error(
      `Não é possível excluir "${alvo.nome}" pois ela está vinculada a pontos de coleta ou registros de descarte.`
    )
  }

  const atualizadas = categorias.filter((c) => c.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(atualizadas))
  return atualizadas
}