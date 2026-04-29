import api from './client'

export type CreateAssignmentSubmissionRequest = {
  assignmentId: number
  submissionText?: string
  file?: File | null
}

export type AssignmentSubmissionItem = {
  submissionId: number
  assignmentId: number
  submissionText?: string | null
  filePath?: string | null
  originalFileName?: string | null
  mimeType?: string | null
  submittedAt: string
  status: 'submitted' | 'late' | string
  title?: string
  dueDate?: string
}

export type AssignmentSubmissionListResponse = {
  status: 'success' | 'error'
  message?: string
  data: AssignmentSubmissionItem[]
}

export type CreateAssignmentSubmissionResponse = {
  status: 'success' | 'error'
  message?: string
  submissionId?: number | string
}

export async function createAssignmentSubmission(
  data: CreateAssignmentSubmissionRequest
) {
  const formData = new FormData()
  formData.append('assignmentId', String(data.assignmentId))

  if (data.submissionText && data.submissionText.trim() !== '') {
    formData.append('submissionText', data.submissionText.trim())
  }

  if (data.file) {
    formData.append('file', data.file)
  }

  const res = await api.post<CreateAssignmentSubmissionResponse>('/api/assignment-submissions', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return res.data
}

export async function getMyAssignmentSubmissions(): Promise<AssignmentSubmissionListResponse> {
  const res = await api.get('/api/student/assignment-submissions')
  const body = res.data as {
    status?: 'success' | 'error'
    message?: string
    data?: unknown
  }

  if (body?.status === 'success' && Array.isArray(body.data)) {
    return {
      status: 'success',
      message: body.message,
      data: body.data as AssignmentSubmissionItem[],
    }
  }

  return {
    status: 'error',
    message: body?.message ?? 'Failed to load submissions',
    data: [],
  }
}
