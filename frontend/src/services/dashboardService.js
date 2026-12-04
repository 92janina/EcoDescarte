import { listarPontos } from './pontosService'
import { listarCategorias } from './categoriasService'

function lerListaStorage(chave) {
  try {
    const salvo = localStorage.getItem(chave)
    if (!salvo) return []
    const dados = JSON.parse(salvo)
    return Array.isArray(dados) ? dados : []
  } catch {
    return []
  }
}

function contarCidadaosReais() {
  const usuariosCadastrados = lerListaStorage('ecodescarte_users')
  if (usuariosCadastrados.length > 0) {
    return usuariosCadastrados.filter((u) => (u.perfil || 'cidadao') === 'cidadao').length
  }

  try {
    const sessaoAtual = JSON.parse(localStorage.getItem('ecodescarte_user') || 'null')
    if (sessaoAtual && sessaoAtual.perfil === 'cidadao') {
      return 1
    }
  } catch {
    // Ignora erro de leitura
  }

  return 0
}

export async function obterIndicadoresDashboard() {
  // Futuro backend: const { data } = await api.get('/dashboard'); return data
  const [pontos, categorias] = await Promise.all([listarPontos(), listarCategorias()])
  const todosDescartes = lerListaStorage('ecodescarte_historico')
  const totalCidadaos = contarCidadaosReais()

  const totalDescartes = todosDescartes.length

  const distribuicaoPorCategoria = categorias.map((cat) => {
    const quantidade = todosDescartes.filter(
      (d) => d.categoria_id === cat.id || d.categoria === cat.nome
    ).length

    const percentual =
      totalDescartes > 0 ? Math.round((quantidade / totalDescartes) * 100) : 0

    return {
      categoria_id: cat.id,
      nome: cat.nome,
      icone: cat.icone,
      cor: cat.borda || '#2d6a4f',
      quantidade,
      percentual
    }
  })

  return {
    totais: {
      pontos: pontos.length,
      categorias: categorias.length,
      cidadaos: totalCidadaos,
      descartes: totalDescartes
    },
    distribuicaoPorCategoria
  }
}