import api from './client'

export interface CreateStudentRequest {
  userName: string
  email: string
  password: string
  programId: number
  semesterId: number
  classId: number
  firstName?: string
  lastName?: string
  dob?: string
  phone?: string
  city?: string
}

export async function createStudent(data: CreateStudentRequest) {
  const response = await api.post('/api/students', data)
  return response.data
}

export async function getStudents(params: {
  page: number
  limit: number
  search?: string
  programId?: number
  classId?: number
}) {
  const res = await api.get('/api/students', { params })
  return res.data
}

export async function getStudentsByClass(classId: number) {
  const res = await api.get(`/api/classes/${classId}/students`)
  return res.data
}

export async function deleteStudent(studentId: number) {
  const response = await api.delete(`/api/students/${studentId}`)
  return response.data
}

export type MyStudentClassItem = {
  classId: number
  className: string
}

export type MyStudentProgram = {
  studentId?: number
  programId: number
  programName: string
  classes?: MyStudentClassItem[]
}

export type MyStudentProgramResponse = {
  status: 'success' | 'error'
  message?: string
  data?: MyStudentProgram
}

export type MyStudentProfile = {
  studentId: number
  userId?: number
  firstName?: string | null
  lastName?: string | null
  userName: string
  email: string
  phone?: string | null
  city?: string | null
  programId?: number | null
  semesterId?: number | null
  classId?: number | null
  enrollmentYear?: string | null
}

export type MyStudentProfileResponse = {
  status: 'success' | 'error'
  message?: string
  data?: MyStudentProfile
}

export type UpdateMyStudentProfileRequest = {
  userName: string
  email: string
  firstName?: string | null
  lastName?: string | null
  phone?: string | null
  city?: string | null
}

export type MyStudentProgramSubjectItem = {
  programId: number
  subjectId: number
  isElective?: number | boolean | null
  subjectName: string
  subjectCode?: string | null
  creditHours?: number | null
}

export type MyStudentProgramSubjectsData = {
  programId: number
  subjects: MyStudentProgramSubjectItem[]
}

export type MyStudentProgramSubjectsResponse = {
  status: 'success' | 'error'
  message?: string
  data?: MyStudentProgramSubjectsData
}

export type MyStudentActiveClassSession = {
  classSessionId: number
  classId: number
  className: string
  subjectId?: number | null
  subjectName?: string | null
  attendanceSessionId?: number | null
  qrToken?: string | null
  checkInUrl?: string | null
  expiresAt?: string | null
  startedAt?: string | null
}

export type MyStudentActiveClassSessionResponse = {
  status: 'success' | 'error'
  message?: string
  data?: MyStudentActiveClassSession | null
}

export async function getMyStudentProgram(): Promise<MyStudentProgramResponse> {
  const res = await api.get('/api/student/program/me')
  return res.data as MyStudentProgramResponse
}

export async function getMyStudentActiveClassSession(): Promise<MyStudentActiveClassSessionResponse> {
  const res = await api.get('/api/student/class-session/active')
  return res.data as MyStudentActiveClassSessionResponse
}

export async function getMyStudentProgramSubjects(): Promise<MyStudentProgramSubjectsResponse> {
  const res = await api.get('/api/student/program/subjects')
  return res.data as MyStudentProgramSubjectsResponse
}

export async function getMyStudentProfile(): Promise<MyStudentProfileResponse> {
  const res = await api.get('/api/student/me')
  return res.data as MyStudentProfileResponse
}

export async function updateMyStudentProfile(
  data: UpdateMyStudentProfileRequest
) {
  const res = await api.put('/api/student/me', data)
  return res.data as {
    status?: 'success' | 'error'
    message?: string
  }
}

