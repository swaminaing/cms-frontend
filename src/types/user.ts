export type Role = 'Admin' | 'Teacher' | 'Student'

export interface User {
  id: number
  roleId: number
}