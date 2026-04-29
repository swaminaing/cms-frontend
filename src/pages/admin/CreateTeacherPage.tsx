import { useMemo, useState } from 'react'
import { createTeacher } from '../../api/teacher'

type Errors = Partial<
  Record<
    'userName' | 'email' | 'password' | 'confirmPassword',
    string
  >
>

function validatePassword(password: string): string[] {
  const errors: string[] = []
  if (password.length < 8) errors.push('At least 8 characters')
  if (!/[A-Z]/.test(password)) errors.push('One uppercase letter')
  if (!/[a-z]/.test(password)) errors.push('One lowercase letter')
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password))
    errors.push('One special character')
  return errors
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export default function CreateTeacherPage() {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [userName, setUserName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [dob, setDob] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')

  const [errors, setErrors] = useState<Errors>({})
  const [success, setSuccess] = useState('')
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(false)

  const normalized = useMemo(
    () => ({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      userName: userName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      city: city.trim(),
      dob: dob.trim(),
    }),
    [firstName, lastName, userName, email, phone, city, dob]
  )

  const validate = () => {
    const e: Errors = {}
    if (!normalized.userName || normalized.userName.length < 4)
      e.userName = 'Username must be at least 4 characters'
    if (!normalized.email || !isValidEmail(normalized.email))
      e.email = 'Invalid email'
    const pwdErrors = validatePassword(password)
    if (pwdErrors.length) e.password = pwdErrors.join(', ')
    if (!confirmPassword) e.confirmPassword = 'Confirm password required'
    else if (password !== confirmPassword)
      e.confirmPassword = 'Passwords do not match'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    setApiError('')
    setSuccess('')
    if (!validate()) return

    const payload: Parameters<typeof createTeacher>[0] = {
      userName: normalized.userName,
      email: normalized.email,
      password,
    }
    if (normalized.firstName) payload.firstName = normalized.firstName
    if (normalized.lastName) payload.lastName = normalized.lastName
    if (normalized.dob) payload.dob = normalized.dob
    if (normalized.phone) payload.phone = normalized.phone
    if (normalized.city) payload.city = normalized.city

    setLoading(true)
    try {
      const res = await createTeacher(payload)
      if (res?.status === 'success') {
        setSuccess(res?.message ?? 'Teacher created successfully')
        setErrors({})
        setFirstName('')
        setLastName('')
        setUserName('')
        setEmail('')
        setPassword('')
        setConfirmPassword('')
        setDob('')
        setPhone('')
        setCity('')
      } else {
        setApiError(res?.message ?? 'Failed to create teacher')
      }
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { details?: string; message?: string } } })
        ?.response?.data
      setApiError(data?.details || data?.message || 'Server error')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition'
  const labelClass = 'text-sm font-medium text-gray-700 mb-1'
  const errorClass = 'text-sm text-red-500 mt-1'

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white shadow-xl rounded-2xl p-8 border border-gray-100">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">
          Create Teacher Account
        </h2>

        {success && (
          <div className="mb-4 bg-green-50 border border-green-200 text-green-700 p-3 rounded-lg">
            {success}
          </div>
        )}

        {apiError && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg">
            {apiError}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-2 gap-5"
        >
          <div>
            <div className={labelClass}>First Name</div>
            <input
              className={inputClass}
              value={firstName}
              onChange={e => setFirstName(e.target.value)}
            />
          </div>
          <div>
            <div className={labelClass}>Last Name</div>
            <input
              className={inputClass}
              value={lastName}
              onChange={e => setLastName(e.target.value)}
            />
          </div>
          <div>
            <div className={labelClass}>Username *</div>
            <input
              className={inputClass}
              value={userName}
              onChange={e => setUserName(e.target.value)}
            />
            {errors.userName && <div className={errorClass}>{errors.userName}</div>}
          </div>
          <div>
            <div className={labelClass}>Email *</div>
            <input
              className={inputClass}
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
            {errors.email && <div className={errorClass}>{errors.email}</div>}
          </div>
          <div>
            <div className={labelClass}>Password *</div>
            <input
              type="password"
              className={inputClass}
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
            {errors.password && <div className={errorClass}>{errors.password}</div>}
          </div>
          <div>
            <div className={labelClass}>Confirm Password *</div>
            <input
              type="password"
              className={inputClass}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
            />
            {errors.confirmPassword && (
              <div className={errorClass}>{errors.confirmPassword}</div>
            )}
          </div>
          <div>
            <div className={labelClass}>Date of Birth</div>
            <input
              type="date"
              className={inputClass}
              value={dob}
              onChange={e => setDob(e.target.value)}
            />
          </div>
          <div>
            <div className={labelClass}>Phone</div>
            <input
              className={inputClass}
              value={phone}
              onChange={e => setPhone(e.target.value)}
            />
          </div>
          <div>
            <div className={labelClass}>City</div>
            <input
              className={inputClass}
              value={city}
              onChange={e => setCity(e.target.value)}
            />
          </div>

          <div className="md:col-span-2 mt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-xl transition disabled:opacity-60"
            >
              {loading ? 'Creating...' : 'Create Teacher'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}