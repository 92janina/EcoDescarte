import axios from 'axios'

const STORAGE_KEY = 'ecodescarte_pontos'

const PONTOS_INICIAIS = [
  {
    id: 1,
    nome: 'Ecoponto Centro Histórico',
    cep: '90020-020',
    endereco: 'Av. Borges de Medeiros, 500 - Centro, Porto Alegre/RS',
    horario: 'Seg a Sáb: 08h às 18h',
    materiais: ['Eletrônicos', 'Pilhas e Baterias', 'Vidro'],
    lat: -30.0277,
    lng: -51.2287
  },
  {
    id: 2,
    nome: 'Coleta Solidária Viamão',
    cep: '94410-000',
    endereco: 'Av. Sen. Salgado Filho, 1200 - Centro, Viamão/RS',
    horario: 'Seg a Sáb: 08h às 17h',
    materiais: ['Eletrônicos', 'Óleo de Cozinha', 'Plástico', 'Vidro'],
    lat: -30.0811,
    lng: -51.0233
  }
]

function inicializarStorage() {
  const salvo = localStorage.getItem(STORAGE_KEY)
  if (!salvo) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(PONTOS_INICIAIS))
    return [...PONTOS_INICIAIS]
  }
  try {
    const lista = JSON.parse(salvo)
    if (!Array.isArray(lista) || lista.length === 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(PONTOS_INICIAIS))
      return [...PONTOS_INICIAIS]
    }
    return lista
  } catch {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(PONTOS_INICIAIS))
    return [...PONTOS_INICIAIS]
  }
}

async function geocodificarEndereco({ logradouro, numero, bairro, cidade, uf }) {
  const consultas = [
    `${logradouro} ${numero || ''}, ${cidade}, ${uf}, Brasil`,
    `${bairro || ''}, ${cidade}, ${uf}, Brasil`,
    `${cidade}, ${uf}, Brasil`
  ]

  for (const q of consultas) {
    if (!q.replace(/[,\s]/g, '')) continue
    try {
      const { data } = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: { format: 'json', limit: 1, q }
      })
      if (data?.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon)
        }
      }
    } catch {
      // Tenta a próxima consulta ou cai no fallback
    }
  }

  // Fallback (região Porto Alegre / Viamão) caso a API não encontre
  const ehViamao = (cidade || '').toLowerCase().includes('viam')
  return ehViamao
    ? { lat: -30.0811, lng: -51.0233 }
    : { lat: -30.0346, lng: -51.2177 }
}

export async function listarPontos() {
  // Futuro backend: const { data } = await api.get('/pontos'); return data
  return inicializarStorage()
}

export async function criarPonto(dados) {
  // Futuro backend: const { data } = await api.post('/pontos', dados); return data
  const pontos = inicializarStorage()
  const coordenadas =
    dados.lat && dados.lng
      ? { lat: dados.lat, lng: dados.lng }
      : await geocodificarEndereco(dados)

  const pontoSalvo = {
    id: Date.now(),
    nome: dados.nome,
    cep: dados.cep,
    endereco: dados.endereco,
    horario: dados.horario || 'Horário não informado',
    materiais: [...dados.materiais],
    lat: coordenadas.lat,
    lng: coordenadas.lng
  }

  pontos.unshift(pontoSalvo)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(pontos))
  return pontoSalvo
}

export async function excluirPonto(id) {
  // Futuro backend: await api.delete(`/pontos/${id}`)
  const pontos = inicializarStorage()
  const atualizados = pontos.filter((p) => p.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(atualizados))
  return atualizados
}