import api from './client'
import type { SubjectRow } from '../types/course'
import type { Teacher } from '../types/teacher'

export type AssignTeacherSubjectRequest = {
  teacherId: number
  subjectId: number
}

type ApiListBody = {
  status?: string
  message?: string
  data?: unknown[]
}

export type SubjectsByTeacherResponse = {
  status: string
  message?: string
  data?: SubjectRow[]
}

export type TeachersBySubjectResponse = {
  status: string
  message?: string
  data?: Teacher[]
}

function normalizeSubjectFromAny(raw: Record<string, unknown>): SubjectRow {
  return {
    subjectId: Number(raw.subjectId ?? raw.subject_id ?? 0),
    subjectName: String(raw.subjectName ?? raw.subject_name ?? '').trim(),
    subjectCode: String(raw.subjectCode ?? raw.subject_code ?? '').trim(),
    creditHours: Number(raw.creditHours ?? raw.credit_hours ?? 0),
    semesterId: Number(raw.semesterId ?? raw.semester_id ?? 0),
  }
}

function normalizeTeacherFromAny(raw: Record<string, unknown>): Teacher {
  return {
    teacherId: Number(raw.teacherId ?? raw.teacher_id ?? raw.id ?? 0),
    firstName: (raw.firstName ?? raw.first_name ?? null) as string | null,
    lastName: (raw.lastName ?? raw.last_name ?? null) as string | null,
    userName: String(raw.userName ?? raw.user_name ?? ''),
    email: String(raw.email ?? ''),
    phone: (raw.phone ?? null) as string | null,
    city: (raw.city ?? null) as string | null,
    hireDate: String(raw.hireDate ?? raw.hire_date ?? ''),
  }
}

/** POST /api/teacher-subjects — Admin assigns a subject to a teacher. */
export async function assignTeacherSubject(data: AssignTeacherSubjectRequest) {
  const res = await api.post('/api/teacher-subjects', data)
  return res.data
}

/** GET /api/teacher-subjects/teacher/:id */
export async function getSubjectsByTeacher(
  teacherId: number
): Promise<SubjectsByTeacherResponse> {
  const res = await api.get(`/api/teacher-subjects/teacher/${teacherId}`)
  const body = res.data as ApiListBody
  if (body?.status === 'success' && Array.isArray(body.data)) {
    return {
      status: 'success',
      message: body.message,
      data: body.data.map(row =>
        normalizeSubjectFromAny(row as Record<string, unknown>)
      ),
    }
  }
  return {
    status: body?.status ?? 'error',
    message: body?.message,
    data: [],
  }
}

/** GET /api/teacher-subjects/subject/:id */
export async function getTeachersBySubject(
  subjectId: number
): Promise<TeachersBySubjectResponse> {
  const res = await api.get(`/api/teacher-subjects/subject/${subjectId}`)
  const body = res.data as ApiListBody
  if (body?.status === 'success' && Array.isArray(body.data)) {
    return {
      status: 'success',
      message: body.message,
      data: body.data.map(row =>
        normalizeTeacherFromAny(row as Record<string, unknown>)
      ),
    }
  }
  return {
    status: body?.status ?? 'error',
    message: body?.message,
    data: [],
  }
}
