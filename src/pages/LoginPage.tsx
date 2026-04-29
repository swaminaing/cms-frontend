import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../auth/useAuth'

export default function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await login(email, password)
    } catch {
      setError('Invalid email or password')
    }
  }

  useEffect(() => {
    if (!user) return
    if (user.roleId === 1) navigate('/admin')
    else if (user.roleId === 2) navigate('/teacher')
    else if (user.roleId === 3) navigate('/student')
  }, [user, navigate])

  return (
    <div className="min-h-screen flex items-center justify-center px-4
      bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900">

      {/* Card */}
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border border-slate-200">

        {/* Header */}
        <div className="px-8 pt-8 pb-6 text-center">
          <h1 className="text-2xl font-semibold text-slate-900">
            Welcome Back
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Conqueror College Management System
          </p>
        </div>

        {/* Divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

        {/* Content */}
        <div className="px-8 py-6">

          {error && (
            <div className="mb-4 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm
                           focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20
                           outline-none transition"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm
                           focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20
                           outline-none transition"
              />
            </div>

            {/* Button */}
            <button
              type="submit"
              className="w-full rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600
                         py-2.5 text-sm font-medium text-white
                         hover:from-indigo-700 hover:to-violet-700
                         transition shadow-md"
            >
              Sign in
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="px-8 pb-6 text-center">
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} College Management System. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  )
}