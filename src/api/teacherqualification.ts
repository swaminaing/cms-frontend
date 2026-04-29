import api from './client'

export const getTeacherQualifications = () =>
  api.get('/api/admin/teacher-qualifications')

export const getTeacherQualification = (id: number) =>
  api.get(`/api/admin/teacher-qualifications/${id}`)

export const createTeacherQualification = (data: {
  teacherId: number
  degreeId: number
  specId: number
}) => api.post('/api/admin/teacher-qualifications', data)

export const updateTeacherQualification = (
  id: number,
  data: { teacherId: number; degreeId: number; specId: number }
) => api.put(`/api/admin/teacher-qualifications/${id}`, data)

export const deleteTeacherQualification = (id: number) =>
  api.delete(`/api/admin/teacher-qualifications/${id}`)