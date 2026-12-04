import axios from 'axios'

const STORAGE_KEY = 'ecodescarte_pontos'

const PONTOS_INICIAIS = [
  {
    id: 1,
    nome: 'Ecoponto Centro Histórico',
    cep: '90020-020',
    logradouro: 'Av. Borges de Medeiros',
    numero: '500',
    bairro: 'Centro Histórico',
    cidade: 'Porto Alegre',
    uf: 'RS',
    endereco: 'Av. Borges de Medeiros, 500 - Centro Histórico, Porto Alegre/RS',
    horario: 'Seg a Sáb: 08h às 18h',
    materiais: ['Eletrônicos', 'Pilhas e Baterias', 'Vidro'],
    lat: -30.0277,
    lng: -51.2287,
    coordenadasAproximadas: false
  },
  {
    id: 2,
    nome: 'Coleta Solidária Viamão',
    cep: '94410-000',
    logradouro: 'Av. Sen. Salgado Filho',
    numero: '1200',
    bairro: 'Centro',
    cidade: 'Viamão',
    uf: 'RS',
    endereco: 'Av. Sen. Salgado Filho, 1200 - Centro, Viamão/RS',
    horario: 'Seg a Sáb: 08h às 17h',
    materiais: ['Eletrônicos', 'Óleo de Cozinha', 'Plástico', 'Vidro'],
    lat: -30.0811,
    lng: -51.0233,
    coordenadasAproximadas: false
  }
]

function formatarEndereco({
  logradouro = '',
  numero = '',
  bairro = '',
  cidade = '',
  uf = '',
  endereco = ''
}) {
  if (logradouro && cidade) {
    const numParte = numero ? `, ${numero}` : ''
    const bairroParte = bairro ? ` - ${bairro}` : ''
    const ufParte = uf ? `/${uf.toUpperCase()}` : ''
    return `${logradouro}${numParte}${bairroParte}, ${cidade}${ufParte}`
  }
  return endereco || 'Endereço não informado'
}

function inicializarStorage() {
  const salvo = localStorage.getItem(STORAGE_KEY)
  if (!salvo) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(PONTOS_INICIAIS))
    return [...PONTOS_INICIAIS]
  }
  try {
    const lista = JSON.parse(salvo)
    if (!Array.isArray(lista)) {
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
    { q: `${logradouro || ''} ${numero || ''}, ${cidade || ''}, ${uf || ''}, Brasil`, aproximada: false },
    { q: `${bairro || ''}, ${cidade || ''}, ${uf || ''}, Brasil`, aproximada: true },
    { q: `${cidade || ''}, ${uf || ''}, Brasil`, aproximada: true }
  ]

  for (const item of consultas) {
    if (!item.q.replace(/[,\s]|Brasil/g, '')) continue
    try {
      const { data } = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: { format: 'json', limit: 1, q: item.q }
      })
      if (data?.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          coordenadasAproximadas: item.aproximada
        }
      }
    } catch {
      // Tenta a próxima consulta ou cai no fallback
    }
  }

  // Fallback sinalizado como aproximado caso a API externa não encontre
  const ehViamao = (cidade || '').toLowerCase().includes('viam')
  return ehViamao
    ? { lat: -30.0811, lng: -51.0233, coordenadasAproximadas: true }
    : { lat: -30.0346, lng: -51.2177, coordenadasAproximadas: true }
}

export async function listarPontos() {
  // Futuro backend: const { data } = await api.get('/pontos'); return data
  return inicializarStorage()
}

export async function criarPonto(dados) {
  // Futuro backend: const { data } = await api.post('/pontos', dados); return data
  const pontos = inicializarStorage()
  const temCoordenadasManuais =
    dados.lat !== undefined && dados.lat !== '' && dados.lng !== undefined && dados.lng !== ''

  const coordenadas = temCoordenadasManuais
    ? {
        lat: Number(dados.lat),
        lng: Number(dados.lng),
        coordenadasAproximadas: false
      }
    : await geocodificarEndereco(dados)

  const novoPonto = {
    id: Date.now(),
    nome: dados.nome.trim(),
    cep: dados.cep || '',
    logradouro: dados.logradouro || '',
    numero: dados.numero || '',
    bairro: dados.bairro || '',
    cidade: dados.cidade || '',
    uf: (dados.uf || '').toUpperCase(),
    horario: dados.horario?.trim() || 'Horário não informado',
    materiais: [...dados.materiais],
    lat: coordenadas.lat,
    lng: coordenadas.lng,
    coordenadasAproximadas: coordenadas.coordenadasAproximadas
  }

  novoPonto.endereco = formatarEndereco(novoPonto)

  pontos.unshift(novoPonto)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(pontos))
  return novoPonto
}

export async function atualizarPonto(id, dados) {
  // Futuro backend: const { data } = await api.put(`/pontos/${id}`, dados); return data
  const pontos = inicializarStorage()
  const indice = pontos.findIndex((p) => p.id === id)

  if (indice === -1) {
    throw new Error('Ponto de coleta não encontrado.')
  }

  const atual = pontos[indice]
  const enderecoMudou =
    (dados.logradouro !== undefined && dados.logradouro !== atual.logradouro) ||
    (dados.numero !== undefined && dados.numero !== atual.numero) ||
    (dados.bairro !== undefined && dados.bairro !== atual.bairro) ||
    (dados.cidade !== undefined && dados.cidade !== atual.cidade) ||
    (dados.uf !== undefined && dados.uf !== atual.uf)

  const informouCoordenadasManuais =
    dados.lat !== undefined &&
    dados.lat !== '' &&
    dados.lng !== undefined &&
    dados.lng !== '' &&
    (Number(dados.lat) !== atual.lat || Number(dados.lng) !== atual.lng)

  let coordenadas = {
    lat: atual.lat,
    lng: atual.lng,
    coordenadasAproximadas: atual.coordenadasAproximadas ?? false
  }

  if (informouCoordenadasManuais) {
    coordenadas = {
      lat: Number(dados.lat),
      lng: Number(dados.lng),
      coordenadasAproximadas: false
    }
  } else if (enderecoMudou) {
    coordenadas = await geocodificarEndereco({
      logradouro: dados.logradouro ?? atual.logradouro,
      numero: dados.numero ?? atual.numero,
      bairro: dados.bairro ?? atual.bairro,
      cidade: dados.cidade ?? atual.cidade,
      uf: dados.uf ?? atual.uf
    })
  }

  const atualizado = {
    ...atual,
    ...dados,
    id: atual.id,
    nome: (dados.nome ?? atual.nome).trim(),
    cep: dados.cep ?? atual.cep ?? '',
    logradouro: dados.logradouro ?? atual.logradouro ?? '',
    numero: dados.numero ?? atual.numero ?? '',
    bairro: dados.bairro ?? atual.bairro ?? '',
    cidade: dados.cidade ?? atual.cidade ?? '',
    uf: (dados.uf ?? atual.uf ?? '').toUpperCase(),
    horario: (dados.horario ?? atual.horario)?.trim() || 'Horário não informado',
    materiais: Array.isArray(dados.materiais) ? [...dados.materiais] : [...atual.materiais],
    lat: coordenadas.lat,
    lng: coordenadas.lng,
    coordenadasAproximadas: coordenadas.coordenadasAproximadas
  }

  atualizado.endereco = formatarEndereco(atualizado)

  pontos[indice] = atualizado
  localStorage.setItem(STORAGE_KEY, JSON.stringify(pontos))
  return atualizado
}

export async function excluirPonto(id) {
  // Futuro backend: await api.delete(`/pontos/${id}`)
  const pontos = inicializarStorage()
  const atualizados = pontos.filter((p) => p.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(atualizados))
  return atualizados
}