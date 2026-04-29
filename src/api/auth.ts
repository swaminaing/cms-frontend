import api from './client'

export interface LoginRequest {
  email: string
  password: string
}

export async function login(data: LoginRequest) {
  const response = await api.post('/api/login', data)
  return response.data
}

export async function logout() {
  const response = await api.post('/api/logout')
  return response.data
}