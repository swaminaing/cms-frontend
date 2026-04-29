/**
 * Row from `Subject` returned by GET /api/courses.
 * PDO may return camelCase or lowercase keys — both are normalized.
 */
export type SubjectRow = {
  subjectId: number
  subjectName: string
  subjectCode: string
  creditHours: number
  semesterId: number
}

export function normalizeSubjectRow(
  raw: Record<string, unknown>
): SubjectRow {
  const subjectId = Number(raw.subjectId ?? raw.subject_id ?? 0)
  const subjectName = String(
    raw.subjectName ?? raw.subject_name ?? ''
  ).trim()
  const subjectCode = String(
    raw.subjectCode ?? raw.subject_code ?? ''
  ).trim()
  const chRaw = raw.creditHours ?? raw.credit_hours
  const creditHours =
    chRaw != null && chRaw !== '' ? Number(chRaw) : 0
  const semesterId = Number(raw.semesterId ?? raw.semester_id ?? 0)
  return {
    subjectId,
    subjectName,
    subjectCode,
    creditHours: Number.isFinite(creditHours) ? creditHours : 0,
    semesterId: Number.isFinite(semesterId) ? semesterId : 0,
  }
}
