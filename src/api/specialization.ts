import api from './client'

export const getSpecializations = () =>
  api.get('/api/admin/specializations')

export const createSpecialization = (data: { specName: string }) =>
  api.post('/api/admin/specializations', data)

export const updateSpecialization = (id: number, data: { specName: string }) =>
  api.put(`/api/admin/specializations/${id}`, data)

export const deleteSpecialization = (id: number) =>
  api.delete(`/api/admin/specializations/${id}`)