import axios from 'axios'

const TOKEN_KEY = 'ecodescarte_token'
const USER_KEY = 'ecodescarte_user'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Anexa o token JWT automaticamente em todas as requisições
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Padroniza mensagens de erro da API e limpa sessão expirada (401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!error.response) {
      error.message =
        'Não foi possível conectar ao servidor. Verifique se a API está em execução.'
      return Promise.reject(error)
    }

    const { status, data } = error.response
    const mensagemServidor = data?.mensagem || data?.message || data?.erro

    if (status === 401) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      window.dispatchEvent(new Event('auth-changed'))
      error.message = mensagemServidor || 'Sessão expirada ou credenciais inválidas.'
    } else if (status === 403) {
      error.message =
        mensagemServidor || 'Acesso negado. Você não tem permissão para esta ação.'
    } else if (status === 404) {
      error.message = mensagemServidor || 'Recurso não encontrado no servidor.'
    } else if (status === 409) {
      error.message =
        mensagemServidor || 'Conflito: registro já existente ou vinculado a outros dados.'
    } else {
      error.message =
        mensagemServidor || 'Ocorreu um erro ao processar a solicitação.'
    }

    return Promise.reject(error)
  }
)

export default api