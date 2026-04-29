export type AttendanceRecordItem = {
  recordId: number
  status: 'present' | 'absent'
  markedTime: string
  attendanceSessionId?: number | null

  studentId?: number | null
  programId?: number | null
  semesterId?: number | null
  classId?: number | null

  firstName?: string | null
  lastName?: string | null
  userName?: string | null
  email?: string | null
  phone?: string | null
}

export type AttendanceRecordsResponse = {
  status: 'success' | 'error'
  message?: string
  data?: AttendanceRecordItem[]
}