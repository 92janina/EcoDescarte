import axios from 'axios'
import api from './api'

async function geocodificarEndereco({ logradouro, numero, bairro, cidade, uf }) {
  const consultas = [
    { q: `${logradouro || ''} ${numero || ''}, ${cidade || ''}, ${uf || ''}, Brasil`, aproximada: false },
    { q: `${bairro || ''}, ${cidade || ''}, ${uf || ''}, Brasil`, aproximada: true },
    { q: `${cidade || ''}, ${uf || ''}, Brasil`, aproximada: true }
  ]

  for (const item of consultas) {
    if (!item.q.replace(/[\s,]|Brasil/g, '')) continue
    try {
      const { data } = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: { format: 'json', limit: 1, q: item.q }
      })
      if (data?.length) {
        return {
          lat: Number(data[0].lat),
          lng: Number(data[0].lon),
          coordenadasAproximadas: item.aproximada
        }
      }
    } catch {
      // Tenta uma busca mais ampla antes de usar o ponto aproximado da cidade.
    }
  }

  const ehViamao = (cidade || '').toLowerCase().includes('viam')
  return ehViamao
    ? { lat: -30.0811, lng: -51.0233, coordenadasAproximadas: true }
    : { lat: -30.0346, lng: -51.2177, coordenadasAproximadas: true }
}

async function prepararDados(dados) {
  const temCoordenadasManuais =
    dados.lat !== undefined && dados.lat !== '' && dados.lng !== undefined && dados.lng !== ''
  const coordenadas = temCoordenadasManuais
    ? { lat: Number(dados.lat), lng: Number(dados.lng), coordenadasAproximadas: false }
    : await geocodificarEndereco(dados)

  return {
    payload: {
      nome: dados.nome,
      cep: dados.cep,
      logradouro: dados.logradouro,
      numero: dados.numero,
      bairro: dados.bairro,
      cidade: dados.cidade,
      uf: dados.uf,
      horario: dados.horario,
      lat: String(coordenadas.lat),
      lng: String(coordenadas.lng),
      materiais: dados.materiais,
      materiaisIds: dados.materiaisIds
    },
    coordenadasAproximadas: coordenadas.coordenadasAproximadas
  }
}

export async function listarPontos() {
  const { data } = await api.get('/pontos')
  return data
}

export async function criarPonto(dados) {
  const preparado = await prepararDados(dados)
  const { data } = await api.post('/pontos', preparado.payload)
  return { ...data, coordenadasAproximadas: preparado.coordenadasAproximadas }
}

export async function atualizarPonto(id, dados) {
  const preparado = await prepararDados(dados)
  const { data } = await api.put(`/pontos/${id}`, preparado.payload)
  return { ...data, coordenadasAproximadas: preparado.coordenadasAproximadas }
}

export async function excluirPonto(id) {
  await api.delete(`/pontos/${id}`)
  return listarPontos()
}