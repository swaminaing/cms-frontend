import api from './client'
import type { AttendanceRecordsResponse } from "../types/attendanceRecord"

export async function getAttendanceRecords(
  params?: {
    sessionId?: number
  }
): Promise<AttendanceRecordsResponse> {
  const res = await api.get('/api/admin/attendance-records', { params })
  return res.data as AttendanceRecordsResponse
}