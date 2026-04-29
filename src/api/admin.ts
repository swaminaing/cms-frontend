import api from './client'

export type MyAdminProfile = {
  id: number
  firstName?: string | null
  lastName?: string | null
  userName: string
  email: string
  phone?: string | null
  city?: string | null
}

export type MyAdminProfileResponse = {
  status: 'success' | 'error'
  message?: string
  data?: MyAdminProfile
}

export type UpdateMyAdminProfileRequest = {
  userName: string
  email: string
  firstName?: string | null
  lastName?: string | null
  phone?: string | null
  city?: string | null
}

export type ResetPasswordRequest = {
  password: string
}

export async function getMyAdminProfile(): Promise<MyAdminProfileResponse> {
  const res = await api.get('/api/admin/me')
  return res.data as MyAdminProfileResponse
}

export async function updateMyAdminProfile(
  data: UpdateMyAdminProfileRequest
) {
  const res = await api.put('/api/admin/me', data)
  return res.data as {
    status?: 'success' | 'error'
    message?: string
  }
}

export async function resetStudentPassword(
  studentId: number,
  data: ResetPasswordRequest
) {
  const res = await api.put(`/api/admin/students/${studentId}/reset-password`, data)
  return res.data as {
    status?: 'success' | 'error'
    message?: string
  }
}

export async function resetTeacherPassword(
  teacherId: number,
  data: ResetPasswordRequest
) {
  const res = await api.put(`/api/admin/teachers/${teacherId}/reset-password`, data)
  return res.data as {
    status?: 'success' | 'error'
    message?: string
  }
}

export async function resetMyAdminPassword(data: ResetPasswordRequest) {
  const res = await api.put('/api/admin/me/reset-password', data)
  return res.data as {
    status?: 'success' | 'error'
    message?: string
  }
}
