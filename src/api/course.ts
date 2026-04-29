import api from './client'
import { normalizeSubjectRow, type SubjectRow } from '../types/course'

type ApiListBody = {
  status: string
  message?: string
  data?: unknown[]
}

export type CoursesListResponse = {
  status: string
  message?: string
  data?: SubjectRow[]
}

/** Body for POST /api/courses and PUT /api/courses/:id — matches CourseController. */
export type SaveSubjectRequest = {
  subjectName: string
  subjectCode: string
  creditHours: number
  semesterId: number
}

function mapCourseList(body: ApiListBody): CoursesListResponse {
  if (body?.status === 'success' && Array.isArray(body.data)) {
    return {
      ...body,
      data: body.data.map(row =>
        normalizeSubjectRow(row as Record<string, unknown>)
      ),
    }
  }
  return body as CoursesListResponse
}

export async function getCourses(): Promise<CoursesListResponse> {
  const res = await api.get('/api/courses')
  return mapCourseList(res.data as ApiListBody)
}

export async function getSubjects(): Promise<CoursesListResponse> {
  const res = await api.get('/api/subjects')
  return mapCourseList(res.data as ApiListBody)
}

export async function createCourse(data: SaveSubjectRequest) {
  const res = await api.post('/api/courses', data)
  return res.data
}

export async function updateCourse(
  subjectId: number,
  data: SaveSubjectRequest
) {
  const res = await api.put(`/api/courses/${subjectId}`, data)
  return res.data
}

export async function deleteCourse(subjectId: number) {
  const res = await api.delete(`/api/courses/${subjectId}`)
  return res.data
}
