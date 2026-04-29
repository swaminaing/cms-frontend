import type { ActiveClassSession } from '../types/classSession'

const STORAGE_KEY = 'activeClassSessions'
const LEGACY_KEY = 'activeClassSession'

function safeParse(raw: string | null): ActiveClassSession[] {
  if (!raw) return []
  try {
    const data = JSON.parse(raw) as unknown
    if (!Array.isArray(data)) return []
    return data.filter(
      s =>
        typeof s === 'object' &&
        s != null &&
        Number((s as ActiveClassSession).classSessionId) > 0
    ) as ActiveClassSession[]
  } catch {
    return []
  }
}

export function getActiveSessions(): ActiveClassSession[] {
  const current = safeParse(sessionStorage.getItem(STORAGE_KEY))
  if (current.length > 0) return current

  const legacyRaw = sessionStorage.getItem(LEGACY_KEY)
  const legacyList = safeParse(legacyRaw ? `[${legacyRaw}]` : null)
  if (legacyList.length > 0) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(legacyList))
    return legacyList
  }

  return []
}

export function setActiveSessions(items: ActiveClassSession[]): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  if (items.length > 0) {
    sessionStorage.setItem(LEGACY_KEY, JSON.stringify(items[0]))
  } else {
    sessionStorage.removeItem(LEGACY_KEY)
  }
}

export function upsertActiveSession(item: ActiveClassSession): void {
  const list = getActiveSessions()
  const next = [item, ...list.filter(s => s.classSessionId !== item.classSessionId)]
  setActiveSessions(next)
}

export function removeActiveSession(classSessionId: number): ActiveClassSession[] {
  const list = getActiveSessions()
  const next = list.filter(s => s.classSessionId !== classSessionId)
  setActiveSessions(next)
  return next
}
