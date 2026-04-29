import { Navigate } from 'react-router'
import { useAuth } from '../auth/useAuth'
import type { JSX } from 'react'

type Props = {
  children: JSX.Element
  allowedRoles?: number[]
}

export default function ProtectedRoute({ children, allowedRoles }: Props) {
  const { user, loading } = useAuth()

  if (loading) return <p>Loading...</p>
  if (!user) return <Navigate to="/login" />

  if (allowedRoles && !allowedRoles.includes(user.roleId)) {
    return <Navigate to="/login" />
  }

  return children
}