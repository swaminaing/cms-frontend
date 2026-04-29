import type { ActiveAttendanceSession } from '../types/attendanceSession'

const STORAGE_KEY = 'activeAttendanceSessions'

function safeParse(raw: string | null): Record<number, ActiveAttendanceSession> {
  if (!raw) return {}

  try {
    const data = JSON.parse(raw) as unknown
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {}

    return Object.entries(data as Record<string, unknown>).reduce<
      Record<number, ActiveAttendanceSession>
    >((acc, [key, value]) => {
      const session = value as ActiveAttendanceSession
      const classSessionId = Number(key)

      if (
        Number.isFinite(classSessionId) &&
        classSessionId > 0 &&
        session &&
        Number(session.attendanceSessionId) > 0 &&
        Number(session.classSessionId) > 0 &&
        typeof session.qrToken === 'string' &&
        typeof session.checkInUrl === 'string'
      ) {
        acc[classSessionId] = {
          attendanceSessionId: Number(session.attendanceSessionId),
          classSessionId: Number(session.classSessionId),
          qrToken: session.qrToken,
          checkInUrl: session.checkInUrl,
          expiresIn: session.expiresIn,
          expiresAt: session.expiresAt,
        }
      }

      return acc
    }, {})
  } catch {
    return {}
  }
}

export function getActiveAttendanceSessions(): Record<number, ActiveAttendanceSession> {
  return safeParse(sessionStorage.getItem(STORAGE_KEY))
}

export function setActiveAttendanceSessions(
  items: Record<number, ActiveAttendanceSession>
): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

export function upsertActiveAttendanceSession(item: ActiveAttendanceSession): void {
  const current = getActiveAttendanceSessions()
  const next = {
    ...current,
    [item.classSessionId]: item,
  }
  setActiveAttendanceSessions(next)
}

export function removeActiveAttendanceSession(classSessionId: number) {
  const current = getActiveAttendanceSessions()
  const next = { ...current }
  delete next[classSessionId]
  setActiveAttendanceSessions(next)
  return next
}
