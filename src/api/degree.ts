import api from './client'

export const getDegrees = () => api.get('/api/admin/degrees')
export const getDegree = (id: number) => api.get(`/api/admin/degrees/${id}`)

export const createDegree = (data: { degreeName: string }) =>
  api.post('/api/admin/degrees', data)

export const updateDegree = (id: number, data: { degreeName: string }) =>
  api.put(`/api/admin/degrees/${id}`, data)

export const deleteDegree = (id: number) =>
  api.delete(`/api/admin/degrees/${id}`)