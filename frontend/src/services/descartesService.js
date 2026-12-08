import api from './api'

export async function listarDescartes() {
  const { data } = await api.get('/descartes')
  return data
}

export async function criarDescarte(dados) {
  const { data } = await api.post('/descartes', {
    ponto_id: dados.ponto_id,
    categoria_id: dados.categoria_id,
    quantidade_estimada: dados.quantidade ?? dados.quantidade_estimada,
    data_descarte: dados.data ?? dados.data_descarte,
    observacao: (dados.observacao || '').trim()
  })
  return data
}

export async function excluirDescarte(id) {
  await api.delete(`/descartes/${id}`)
  return listarDescartes()
}
