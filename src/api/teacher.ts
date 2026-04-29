import api from './client'
import type { Teacher, UpdateTeacherRequest } from '../types/teacher'

export interface CreateTeacherRequest {
  userName: string
  email: string
  password: string
  firstName?: string
  lastName?: string
  dob?: string
  phone?: string
  city?: string
}

export type TeacherClassItem = {
  classId: number
  subjectId?: number
  className: string
  programName: string
  semesterNumber: number
}

export type TeacherClassesResponse = {
  status: 'success' | 'error'
  message?: string
  data: TeacherClassItem[]
}

export type TeacherSubjectItem = {
  subjectId: number
  subjectName: string
  subjectCode?: string | null
  creditHours?: number | null
}

export type TeacherSubjectStudentItem = {
  studentId: number
  firstName?: string | null
  lastName?: string | null
  userName: string
  email: string
}

export type TeacherMeResponse = {
  status: 'success' | 'error'
  message?: string
  data?: Teacher
}

export type TeacherSubjectsResponse = {
  status: 'success' | 'error'
  message?: string
  data: TeacherSubjectItem[]
}

export type TeacherSubjectStudentsResponse = {
  status: 'success' | 'error'
  message?: string
  data: TeacherSubjectStudentItem[]
}

export type UpdateMyTeacherProfileRequest = {
  userName: string
  email: string
  firstName?: string | null
  lastName?: string | null
  phone?: string | null
  city?: string | null
}

export async function getTeachers() {
  const res = await api.get('/api/teachers')
  return res.data
}

export async function getMyClasses(): Promise<TeacherClassesResponse> {
  const res = await api.get('/api/teacher/classes')
  const body = res.data as {
    status?: 'success' | 'error'
    message?: string
    data?: unknown
  }

  if (body?.status === 'success' && Array.isArray(body.data)) {
    return {
      status: 'success',
      message: body.message,
      data: body.data as TeacherClassItem[],
    }
  }

  return {
    status: 'error',
    message: body?.message ?? 'Failed to load classes',
    data: [],
  }
}

export async function getTeacher(teacherId: number): Promise<{
  status: string
  message?: string
  data?: Teacher & {
    dob?: string | null
    gender?: string | null
    status?: number
  }
}> {
  try {
    const res = await api.get(`/api/teachers/${teacherId}`)
    return res.data
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status
    if (status !== 404) throw err
    const listRes = (await getTeachers()) as {
      status?: string
      data?: Teacher[]
    }
    if (listRes?.status !== 'success' || !Array.isArray(listRes.data)) {
      return { status: 'error', message: 'Teacher not found' }
    }
    const row = listRes.data.find(
      t => Number(t.teacherId) === Number(teacherId)
    )
    if (!row) return { status: 'error', message: 'Teacher not found' }
    return {
      status: 'success',
      data: {
        ...row,
        dob: undefined,
        gender: undefined,
        status: 1,
      },
    }
  }
}

export async function createTeacher(data: CreateTeacherRequest) {
  const response = await api.post('/api/teachers', data)
  return response.data
}

export async function updateTeacher(
  teacherId: number,
  data: UpdateTeacherRequest
) {
  const response = await api.put(`/api/teachers/${teacherId}`, data)
  return response.data
}

export async function deleteTeacher(teacherId: number) {
  const response = await api.delete(`/api/teachers/${teacherId}`)
  return response.data
}

export type StartClassSessionRequest = {
  classId: number
  subjectId: number
}

export type StartClassSessionResponse = {
  status: 'success' | 'error'
  message?: string
  classSessionId?: number
}


export async function startClassSession(
  payload: StartClassSessionRequest
): Promise<StartClassSessionResponse> {
  const res = await api.post('/api/class-sessions/start', payload)
  return res.data as StartClassSessionResponse
}

export async function getMyTeacherProfile(): Promise<TeacherMeResponse> {
  const res = await api.get('/api/teacher/me')
  return res.data as TeacherMeResponse
}

export async function getMyTeacherSubjects(): Promise<TeacherSubjectsResponse> {
  const res = await api.get('/api/teacher/subjects')
  const body = res.data as {
    status?: 'success' | 'error'
    message?: string
    data?: unknown
  }

  if (body?.status === 'success' && Array.isArray(body.data)) {
    return {
      status: 'success',
      message: body.message,
      data: body.data as TeacherSubjectItem[],
    }
  }

  return {
    status: 'error',
    message: body?.message ?? 'Failed to load subjects',
    data: [],
  }
}

export async function getStudentsByTeacherSubject(
  subjectId: number
): Promise<TeacherSubjectStudentsResponse> {
  const res = await api.get(`/api/teacher/subjects/${subjectId}/students`)
  const body = res.data as {
    status?: 'success' | 'error'
    message?: string
    data?: unknown
  }

  if (body?.status === 'success' && Array.isArray(body.data)) {
    return {
      status: 'success',
      message: body.message,
      data: body.data as TeacherSubjectStudentItem[],
    }
  }

  return {
    status: 'error',
    message: body?.message ?? 'Failed to load students',
    data: [],
  }
}

export async function updateMyTeacherProfile(
  data: UpdateMyTeacherProfileRequest
) {
  const res = await api.put('/api/teacher/me', data)
  return res.data as {
    status?: 'success' | 'error'
    message?: string
  }
}
