import api from './client'

export async function getPrograms() {
  const res = await api.get('/api/programs')
  return res.data
}

export async function getSemesters() {
  const res = await api.get('/api/semesters')
  return res.data
}

export async function getClasses() {
  const res = await api.get('/api/classes')
  return res.data
}
