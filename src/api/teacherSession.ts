import api from './client'

export const startClassSession = (classId: number, subjectId: number) =>
  api.post('/api/teacher/class-sessions/start', {
    classId,
    subjectId,
  })

export const endClassSession = (classSessionId: number) =>
  api.post('/api/teacher/class-sessions/end', {
    classSessionId,
  })