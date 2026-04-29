import api from './client'

const START_PATH = '/api/attendance-sessions/start'

export type AttendanceSessionResponse = {
  status: 'success' | 'error'
  message?: string
  attendanceSessionId?: number
  classSessionId?: number
  qrToken?: string
  checkInUrl?: string
  expiresIn?: string
  expiresAt?: string
}

export async function startAttendanceSession(classSessionId: number) {
  const res = await api.post<AttendanceSessionResponse>(START_PATH, {
    classSessionId,
  })
  return res.data
}

export async function endAttendanceSession(attendanceSessionId: number) {
  try {
    const res = await api.post<AttendanceSessionResponse>(
      `/api/attendance-sessions/${attendanceSessionId}/end`
    )
    return res.data
  } catch {
    const fallback = await api.post<AttendanceSessionResponse>(
      '/api/attendance-sessions/end',
      { attendanceSessionId }
    )
    return fallback.data
  }
}
