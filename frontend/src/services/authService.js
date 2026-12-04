import api from './api'

const TOKEN_KEY = 'ecodescarte_token'
const USER_KEY = 'ecodescarte_user'

function salvarSessao(token, usuario) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  }
  if (usuario) {
    localStorage.setItem(USER_KEY, JSON.stringify(usuario))
  }
  window.dispatchEvent(new Event('auth-changed'))
}

export async function login({ email, senha }) {
  const { data } = await api.post('/auth/login', {
    email: email.trim().toLowerCase(),
    senha
  })

  const usuario = data.usuario || data.user
  if (!data.token || !usuario) {
    throw new Error('Resposta de autenticação inválida do servidor.')
  }

  salvarSessao(data.token, usuario)
  return usuario
}

export async function register({ nome, email, senha }) {
  // Não envia perfil pelo frontend; o servidor atribui "cidadao" por segurança
  const { data } = await api.post('/auth/register', {
    nome: nome.trim(),
    email: email.trim().toLowerCase(),
    senha
  })

  const usuario = data.usuario || data.user
  if (data.token && usuario) {
    salvarSessao(data.token, usuario)
  }

  return data
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  window.dispatchEvent(new Event('auth-changed'))
}

export function obterToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function obterUsuarioAtual() {
  try {
    const salvo = localStorage.getItem(USER_KEY)
    return salvo ? JSON.parse(salvo) : null
  } catch {
    return null
  }
}

export function estaAutenticado() {
  return Boolean(obterToken() && obterUsuarioAtual())
}

export function ehAdmin() {
  const usuario = obterUsuarioAtual()
  return usuario?.perfil === 'admin'
}