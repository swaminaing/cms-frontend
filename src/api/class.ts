import api from './client'
import type { Teacher } from '../types/teacher'

export type ClassRow = {
  classId: number
  className: string
  programId: number
  programName?: string
  semesterId: number
  semesterNumber?: number
}

export type AssignTeacherToClassRequest = {
  teacherId: number
}

/** Subject entry nested under each teacher from GET /api/classes/:id/teachers */
export type TeacherByClassSubject = {
  subjectId: number
  subjectName: string
  subjectCode: string
}

/** Row shape from GET /api/classes/:id/teachers (PHP; subjects parsed loosely) */
export type TeacherByClassApiRow = {
  teacherId: number
  teacherName: string
  teacherEmail: string
  subjects?: unknown
}

export type ClassTeacherRow = Teacher & { subjects: TeacherByClassSubject[] }

export type SaveClassRequest = {
  className: string
  programId: number
  semesterId: number
}

type ApiClassBody = {
  status?: 'success' | 'error' | string
  message?: string
  data?: unknown
  classes?: unknown
  rows?: unknown
  items?: unknown
  class?: unknown
}

export type ClassesResponse = {
  status: 'success' | 'error'
  message?: string
  data?: ClassRow[]
}

export type ClassResponse = {
  status: 'success' | 'error'
  message?: string
  data?: ClassRow
}

export type TeachersByClassResponse = {
  status: 'success' | 'error'
  message?: string
  class?: ClassRow
  data?: ClassTeacherRow[]
}

type TeachersByClassApiPayload = {
  status: 'success' | 'error'
  message?: string
  class?: ClassRow
  data?: TeacherByClassApiRow[]
}

/** PDO / json often uses different key casing than our TS types */
function lowerKeyMap(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) {
    out[k.toLowerCase()] = v
  }
  return out
}

function parseSubjectsFromApi(raw: unknown): TeacherByClassSubject[] {
  if (!Array.isArray(raw)) return []
  const out: TeacherByClassSubject[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const o = lowerKeyMap(item as Record<string, unknown>)
    const subjectId = Number(o.subjectid ?? o.subject_id ?? 0)
    const subjectName = String(o.subjectname ?? o.subject_name ?? '').trim()
    const subjectCode = String(o.subjectcode ?? o.subject_code ?? '').trim()
    const idOk = Number.isFinite(subjectId) && subjectId > 0
    if (!subjectName && !subjectCode && !idOk) continue
    out.push({
      subjectId: idOk ? subjectId : 0,
      subjectName,
      subjectCode,
    })
  }
  return out
}

function mapTeacherByClassRow(row: TeacherByClassApiRow): ClassTeacherRow {
  const subjects = parseSubjectsFromApi(row.subjects)

  return {
    teacherId: row.teacherId,
    firstName: null,
    lastName: null,
    userName: row.teacherName,
    email: row.teacherEmail,
    phone: null,
    city: null,
    hireDate: '',
    subjects,
  }
}

function normalizeClassRow(raw: Record<string, unknown>): ClassRow {
  return {
    classId: Number(raw.classId ?? raw.classid ?? raw.class_id ?? 0),
    className: String(raw.className ?? raw.classname ?? raw.class_name ?? '').trim(),
    programId: Number(raw.programId ?? raw.programid ?? raw.program_id ?? 0),
    programName: String(
      raw.programName ?? raw.programname ?? raw.program_name ?? ''
    ).trim(),
    semesterId: Number(raw.semesterId ?? raw.semesterid ?? raw.semester_id ?? 0),
    semesterNumber: Number(
      raw.semesterNumber ?? raw.semesternumber ?? raw.semester_number ?? 0
    ),
  }
}

function normalizeClassListBody(body: unknown): ClassesResponse {
  if (Array.isArray(body)) {
    return {
      status: 'success',
      data: body
        .filter(row => row && typeof row === 'object')
        .map(row => normalizeClassRow(row as Record<string, unknown>)),
    }
  }

  const payload = (body ?? {}) as ApiClassBody
  const listCandidate = Array.isArray(payload.data)
    ? payload.data
    : Array.isArray(payload.classes)
      ? payload.classes
      : Array.isArray(payload.rows)
        ? payload.rows
        : Array.isArray(payload.items)
          ? payload.items
          : null

  if (listCandidate) {
    return {
      status: 'success',
      message: payload.message,
      data: listCandidate
        .filter(row => row && typeof row === 'object')
        .map(row => normalizeClassRow(row as Record<string, unknown>)),
    }
  }

  return {
    status: 'error',
    message: payload?.message,
    data: [],
  }
}

function normalizeClassBody(body: unknown): ClassResponse {
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    const direct = body as Record<string, unknown>
    const isDirectClass =
      direct.classId != null || direct.classid != null || direct.class_id != null
    if (isDirectClass) {
      return {
        status: 'success',
        data: normalizeClassRow(direct),
      }
    }
  }

  const payload = (body ?? {}) as ApiClassBody
  const row =
    (payload?.data && typeof payload.data === 'object' ? payload.data : null) ??
    (payload?.class && typeof payload.class === 'object' ? payload.class : null)

  if (row && typeof row === 'object') {
    return {
      status: 'success',
      message: payload.message,
      data: normalizeClassRow(row as Record<string, unknown>),
    }
  }

  return {
    status: 'error',
    message: payload?.message,
  }
}

export const getClasses = async (): Promise<ClassesResponse> =>
  normalizeClassListBody((await api.get('/api/classes')).data)
export const getClass = async (classId: number): Promise<ClassResponse> =>
  normalizeClassBody((await api.get(`/api/classes/${classId}`)).data)
export const createClass = async (data: SaveClassRequest) =>
  (await api.post('/api/classes', data)).data
export const updateClass = async (classId: number, data: SaveClassRequest) =>
  (await api.put(`/api/classes/${classId}`, data)).data
export const deleteClass = async (classId: number) =>
  (await api.delete(`/api/classes/${classId}`)).data

export const getTeachersByClass = async (
  classId: number
): Promise<TeachersByClassResponse> => {
  const res = (await api.get(`/api/classes/${classId}/teachers`))
    .data as TeachersByClassApiPayload

  if (res.status === 'success' && Array.isArray(res.data)) {
    return {
      ...res,
      data: res.data.map(mapTeacherByClassRow),
    }
  }

  return {
    status: res.status,
    message: res.message,
    class: res.class,
  }
}

export async function assignTeacherToClass(
  classId: number,
  data: AssignTeacherToClassRequest
) {
  const res = await api.post(`/api/classes/${classId}/assign-teacher`, data)
  return res.data
}