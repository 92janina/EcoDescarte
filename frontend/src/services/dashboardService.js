import api from './api'

export async function obterIndicadoresDashboard() {
  const { data } = await api.get('/admin/dashboard')
  return data
}
