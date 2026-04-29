export interface AuthUser {
  id: number
  roleId: number
  teacherId?: number
  userName?: string
  email?: string
  firstName?: string
  lastName?: string
}

export interface AuthContextType {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}
