import { useEffect, useState } from 'react'
import {
  getMyStudentProfile,
  updateMyStudentProfile,
  type MyStudentProfileResponse,
} from '../../api/student'

type ProfileForm = {
  userName: string
  email: string
  firstName: string
  lastName: string
  phone: string
  city: string
  enrollmentYear: string
  programId: string
  semesterId: string
  classId: string
}

const emptyForm: ProfileForm = {
  userName: '',
  email: '',
  firstName: '',
  lastName: '',
  phone: '',
  city: '',
  enrollmentYear: '',
  programId: '',
  semesterId: '',
  classId: '',
}

export default function StudentProfilePage() {
  const [form, setForm] = useState<ProfileForm>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let mounted = true

    const loadProfile = async () => {
      setLoading(true)
      setError('')

      try {
        const res: MyStudentProfileResponse = await getMyStudentProfile()
        if (!mounted) return

        if (res.status === 'success' && res.data) {
          setForm({
            userName: res.data.userName ?? '',
            email: res.data.email ?? '',
            firstName: res.data.firstName ?? '',
            lastName: res.data.lastName ?? '',
            phone: res.data.phone ?? '',
            city: res.data.city ?? '',
            enrollmentYear: res.data.enrollmentYear ?? '',
            programId:
              res.data.programId != null ? String(res.data.programId) : '',
            semesterId:
              res.data.semesterId != null ? String(res.data.semesterId) : '',
            classId: res.data.classId != null ? String(res.data.classId) : '',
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
      const res = await updateMyStudentProfile({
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
        <h2 className="text-2xl font-semibold">My Profile</h2>
        <p className="mt-2 text-sm text-gray-600">
          View and edit your basic student information.
        </p>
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
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">Email</label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">First name</label>
            <input
              name="firstName"
              value={form.firstName}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">Last name</label>
            <input
              name="lastName"
              value={form.lastName}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">Phone</label>
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">City</label>
            <input
              name="city"
              value={form.city}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">Program ID</label>
            <input
              value={form.programId}
              readOnly
              className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-gray-600 outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">Semester ID</label>
            <input
              value={form.semesterId}
              readOnly
              className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-gray-600 outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">Class ID</label>
            <input
              value={form.classId}
              readOnly
              className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-gray-600 outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-600">
              Enrollment Year
            </label>
            <input
              value={form.enrollmentYear}
              readOnly
              className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-gray-600 outline-none"
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-6 py-2 text-white shadow hover:bg-emerald-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Update Profile'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
