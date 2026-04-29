import api from './client'

export type CreateAssignmentRequest = {
  title: string
  description: string
  dueDate: string
  subjectId: number
}

export type AssignmentItem = {
  assignmentId: number
  title: string
  description: string
  dueDate: string
}

export type CreateAssignmentResponse = {
  status: 'success' | 'error'
  message?: string
  assignmentId?: number | string
}

export type AssignmentListResponse = {
  status: 'success' | 'error'
  message?: string
  data: AssignmentItem[]
}

export async function createAssignment(data: CreateAssignmentRequest) {
  const res = await api.post<CreateAssignmentResponse>('/api/assignments', data)
  return res.data
}

export async function getAssignmentsBySubject(
  subjectId: number
): Promise<AssignmentListResponse> {
  const res = await api.get(`/api/subjects/${subjectId}/assignments`)
  const body = res.data as {
    status?: 'success' | 'error'
    message?: string
    data?: unknown
  }

  if (body?.status === 'success' && Array.isArray(body.data)) {
    return {
      status: 'success',
      message: body.message,
      data: body.data as AssignmentItem[],
    }
  }

  return {
    status: 'error',
    message: body?.message ?? 'Failed to load assignments',
    data: [],
  }
}
