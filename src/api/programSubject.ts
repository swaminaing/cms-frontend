import api from './client'
import { getSubjects } from './course'

export type Subject = {
  subjectId: number
  subjectName: string
}

export async function getProgramSubjects(programId: number) {
  const res = await api.get(`/api/programs/${programId}/subjects`)
  return res.data
}

export async function addSubjectToProgram(data: {
  programId: number
  subjectId: number
}) {
  const res = await api.post('/api/program-subjects', data)
  return res.data
}

export async function removeSubjectFromProgram(
  programId: number,
  subjectId: number
) {
  const res = await api.delete(`/api/programs/${programId}/subjects/${subjectId}`)
  return res.data
}

/** Loads courses (subjects) from GET /api/courses for the program dropdown. */
export async function getAllSubjects() {
  const res = await getSubjects()
  if (res?.status === 'success' && Array.isArray(res.data)) {
    return {
      status: 'success' as const,
      data: res.data.map(s => ({
        subjectId: s.subjectId,
        subjectName: s.subjectName,
      })),
    }
  }
  return res
}