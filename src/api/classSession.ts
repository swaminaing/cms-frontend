import api from './client'

/** Align with your PHP router (e.g. ClassSessionController routes). */
const START_PATH = '/api/class-sessions/start'
const END_PATH = '/api/class-sessions/end'

export interface StartClassSessionBody {
  classId: number
  subjectId: number
}

export interface StartClassSessionSuccess {
  status: 'success'
  message: string
  classSessionId: number
}

export async function startClassSession(body: StartClassSessionBody) {
  const res = await api.post<StartClassSessionSuccess>(START_PATH, body)
  return res.data
}

export async function endClassSession(classSessionId: number) {
  const res = await api.post<{ status: string; message: string }>(END_PATH, {
    classSessionId,
  })
  return res.data
}
