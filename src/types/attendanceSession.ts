export type ActiveAttendanceSession = {
  attendanceSessionId: number
  classSessionId: number
  qrToken: string
  checkInUrl: string
  expiresIn?: string
  expiresAt?: string
}
