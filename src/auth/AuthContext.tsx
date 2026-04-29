import { createContext, useEffect, useState } from 'react'
import { login as apiLogin, logout as apiLogout } from '../api/auth'
import type { AuthContextType, AuthUser } from '../types/auth'

export const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

    useEffect(() => {
  console.log('[AuthProvider] useEffect running')

  try {
    const storedUser = localStorage.getItem('authUser')
    console.log('[AuthProvider] storedUser:', storedUser)

    if (storedUser) {
      setUser(JSON.parse(storedUser))
      console.log('[AuthProvider] user restored')
    }
  } catch (err) {
    console.error('[AuthProvider] parse error', err)
    localStorage.removeItem('authUser')
  } finally {
    setLoading(false)
    console.log('[AuthProvider] loading set to false')
  }
    }, [])

  const login = async (email: string, password: string) => {
  const response = await apiLogin({ email, password })

  console.log('LOGIN RESPONSE FROM BACKEND:', response)

  if (response.status !== 'success') {
    throw new Error(response.message || 'Login failed')
  }

  const loggedInUser = response.user   
  setUser(loggedInUser)
  localStorage.setItem('authUser', JSON.stringify(loggedInUser))
}

  const logout = async () => {
    await apiLogout()
    setUser(null)
    localStorage.removeItem('authUser')
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
