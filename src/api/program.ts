import api from './client'

export type Program = {
  programId: number
  programName: string
  durationYear: number
}

export const getPrograms = async () => {
  const res = await api.get('/api/programs')
  return res.data
}

export const createProgram = async (data: {
  programName: string
  durationYear: number
}) => {
  const res = await api.post('/api/programs', data)
  return res.data
}

export const updateProgram = async (
  programId: number,
  data: { programName: string; durationYear: number }
) => {
  const res = await api.put(`/api/programs/${programId}`, data)
  return res.data
}

export const deleteProgram = async (programId: number) => {
  const res = await api.delete(`/api/programs/${programId}`)
  return res.data
}