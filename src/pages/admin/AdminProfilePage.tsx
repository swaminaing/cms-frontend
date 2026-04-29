import { useEffect, useState } from 'react'
import PasswordResetModal from '../../components/PasswordResetModal'
import {
  getMyAdminProfile,
  resetMyAdminPassword,
  updateMyAdminProfile,
  type MyAdminProfileResponse,
} from '../../api/admin'

type ProfileForm = {
  userName: string
  email: string
  firstName: string
  lastName: string
  phone: string
  city: string
}

const emptyForm: ProfileForm = {
  userName: '',
  email: '',
  firstName: '',
  lastName: '',
  phone: '',
  city: '',
}

export default function AdminProfilePage() {
  const [form, setForm] = useState<ProfileForm>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [passwordModalOpen, setPasswordModalOpen] = useState(false)
  const [resettingPassword, setResettingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let mounted = true

    const loadProfile = async () => {
      setLoading(true)
      setError('')

      try {
        const res: MyAdminProfileResponse = await getMyAdminProfile()
        if (!mounted) return

        if (res.status === 'success' && res.data) {
          setForm({
            userName: res.data.userName ?? '',
            email: res.data.email ?? '',
            firstName: res.data.firstName ?? '',
            lastName: res.data.lastName ?? '',
            phone: res.data.phone ?? '',
            city: res.data.city ?? '',
          })
          return
        }

        setError(res.message ?? 'Failed to load profile')
      } catch (err: unknown) {
        if (!mounted) return
        const message =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message ?? 'Failed to load profile'
        setError(message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadProfile()

    return () => {
      mounted = false
    }
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const res = await updateMyAdminProfile({
        userName: form.userName.trim(),
        email: form.email.trim(),
        firstName: form.firstName.trim() || null,
        lastName: form.lastName.trim() || null,
        phone: form.phone.trim() || null,
        city: form.city.trim() || null,
      })

      if (res?.status === 'success') {
        setSuccess(res.message ?? 'Profile updated successfully')
        return
      }

      setError(res?.message ?? 'Failed to update profile')
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to update profile'
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordReset = async (password: string) => {
    setResettingPassword(true)
    setPasswordError('')
    setError('')
    setSuccess('')

    try {
      const res = await resetMyAdminPassword({ password })
      if (res?.status === 'success') {
        setSuccess(res.message ?? 'Password reset successfully')
        setPasswordModalOpen(false)
        return
      }

      setPasswordError(res?.message ?? 'Failed to reset password')
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to reset password'
      setPasswordError(message)
    } finally {
      setResettingPassword(false)
    }
  }

  if (loading) {
    return (
      <div className="rounded bg-white p-6 shadow">
        <p className="text-gray-500">Loading profile...</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded bg-white p-6 shadow">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">My Profile</h2>
            <p className="mt-2 text-sm text-gray-600">
              View and edit your basic admin information.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setPasswordError('')
              setPasswordModalOpen(true)
            }}
            className="rounded-lg border border-amber-200 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-50"
          >
            Reset My Password
          </button>
        </div>
      </section>

      <section className="rounded bg-white p-6 shadow">
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {!error && success && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-gray-600">Username</label>
            <input
              name="userName"
              value={form.userName}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">Email</label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">First name</label>
            <input
              name="firstName"
              value={form.firstName}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">Last name</label>
            <input
              name="lastName"
              value={form.lastName}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">Phone</label>
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">City</label>
            <input
              name="city"
              value={form.city}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-6 py-2 text-white shadow hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Update Profile'}
            </button>
          </div>
        </form>
      </section>

      {passwordModalOpen && (
        <PasswordResetModal
          title="Reset Admin Password"
          description="Set a new password for your admin account. Use the new password the next time you sign in."
          error={passwordError}
          submitting={resettingPassword}
          onCancel={() => {
            if (resettingPassword) return
            setPasswordModalOpen(false)
            setPasswordError('')
          }}
          onSubmit={handlePasswordReset}
        />
      )}
    </div>
  )
}
