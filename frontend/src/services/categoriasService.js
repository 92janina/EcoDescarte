import api from './api'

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

const PADROES_VISUAIS = {
  Eletrônicos: { icone: 'eletronicos', cor: '#9333ea', borda: '#a855f7' },
  'Pilhas e Baterias': { icone: 'pilhas', cor: '#65a30d', borda: '#84cc16' },
  'Óleo de Cozinha': { icone: 'oleo', cor: '#92400e', borda: '#b45309' },
  Vidro: { icone: 'vidro', cor: '#059669', borda: '#10b981' },
  Plástico: { icone: 'plastico', cor: '#ea580c', borda: '#f97316' },
  'Papel e Papelão': { icone: 'papel', cor: '#0284c7', borda: '#0ea5e9' }
}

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

function normalizarCategoria(categoria) {
  const padrao = PADROES_VISUAIS[categoria.nome] || {}
  const corLegada = MAPA_CORES_LEGADO[categoria.cor]
  return {
    id: categoria.id,
    nome: (categoria.nome || '').trim(),
    icone: MAPA_ICONES_LEGADO[categoria.icone] || categoria.icone || padrao.icone || 'plastico',
    cor: corLegada?.cor || categoria.cor || padrao.cor || '#059669',
    borda: corLegada?.borda || categoria.borda || padrao.borda || '#10b981',
    descricao: (categoria.descricao || '').trim(),
    dica: (categoria.dica || categoria.orientacao_descarte || '').trim()
  }
}

function payloadApi(dados) {
  return {
    nome: dados.nome,
    descricao: dados.descricao,
    dica: dados.dica,
    icone: dados.icone,
    cor: dados.cor,
    borda: dados.borda
  }
}

export async function listarCategorias() {
  const { data } = await api.get('/categorias')
  return data.map(normalizarCategoria)
}

export async function criarCategoria(dados) {
  const { data } = await api.post('/categorias', payloadApi(dados))
  return normalizarCategoria(data)
}

export async function atualizarCategoria(id, dados) {
  const { data } = await api.put(`/categorias/${id}`, payloadApi(dados))
  return normalizarCategoria(data)
}

export async function excluirCategoria(id) {
  await api.delete(`/categorias/${id}`)
  return listarCategorias()
}
