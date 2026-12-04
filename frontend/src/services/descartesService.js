const STORAGE_KEY = 'ecodescarte_historico'
const USER_KEY = 'ecodescarte_user'

function obterUsuarioAtual() {
  try {
    const salvo = localStorage.getItem(USER_KEY)
    if (!salvo) return null
    const usuario = JSON.parse(salvo)
    const identificador = usuario.id ?? usuario.email
    if (!identificador) return null
    return {
      identificador: String(identificador),
      id: usuario.id ?? null,
      email: usuario.email || ''
    }
  } catch {
    return null
  }
}

function lerTodosRegistros() {
  try {
    const salvo = localStorage.getItem(STORAGE_KEY)
    if (!salvo) return []
    const lista = JSON.parse(salvo)
    return Array.isArray(lista) ? lista : []
  } catch {
    return []
  }
}

function pertenceAoUsuario(registro, usuario) {
  if (!usuario) return false
  if (registro.usuario_chave) {
    return String(registro.usuario_chave) === usuario.identificador
  }
  if (usuario.id != null && registro.usuario_id != null) {
    return String(registro.usuario_id) === String(usuario.id)
  }
  if (usuario.email && registro.usuario_email) {
    return registro.usuario_email.toLowerCase() === usuario.email.toLowerCase()
  }
  return false
}

export async function listarDescartes() {
  // Futuro backend: const { data } = await api.get('/descartes'); return data
  const usuario = obterUsuarioAtual()
  if (!usuario) return []

  const todos = lerTodosRegistros()
  return todos.filter((item) => pertenceAoUsuario(item, usuario))
}

export async function criarDescarte(dados) {
  // Futuro backend: const { data } = await api.post('/descartes', dados); return data
  const usuario = obterUsuarioAtual()
  if (!usuario) {
    throw new Error('Sessão expirada. Faça login novamente para registrar um descarte.')
  }

  const todos = lerTodosRegistros()

  const novoRegistro = {
    id: Date.now(),
    usuario_chave: usuario.identificador,
    usuario_id: usuario.id,
    usuario_email: usuario.email,
    categoria_id: dados.categoria_id,
    categoria: dados.categoria,
    ponto_id: dados.ponto_id,
    ponto: dados.ponto,
    quantidade: dados.quantidade.trim(),
    quantidade_estimada: dados.quantidade.trim(),
    data: dados.data,
    data_descarte: dados.data,
    observacao: (dados.observacao || '').trim()
  }

  todos.unshift(novoRegistro)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
  return novoRegistro
}

export async function excluirDescarte(id) {
  // Futuro backend: await api.delete(`/descartes/${id}`)
  const usuario = obterUsuarioAtual()
  if (!usuario) {
    throw new Error('Sessão expirada. Faça login novamente.')
  }

  const todos = lerTodosRegistros()
  const alvo = todos.find((item) => item.id === id)

  if (!alvo || !pertenceAoUsuario(alvo, usuario)) {
    throw new Error('Registro não encontrado ou sem permissão para excluir.')
  }

  const restantes = todos.filter((item) => item.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(restantes))
  return restantes.filter((item) => pertenceAoUsuario(item, usuario))
}