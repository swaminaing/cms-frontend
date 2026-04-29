import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { getCourses } from '../../api/course'
import { getTeacher, updateTeacher } from '../../api/teacher'
import { assignTeacherSubject } from '../../api/teacherSubject'
import type { SubjectRow } from '../../types/course'
import type { Teacher } from '../../types/teacher'

type FormState = {
  userName: string
  email: string
  firstName: string
  lastName: string
  dob: string
  gender: string
  phone: string
  city: string
  status: number
  hireDate: string
}

const emptyForm: FormState = {
  userName: '',
  email: '',
  firstName: '',
  lastName: '',
  dob: '',
  gender: '',
  phone: '',
  city: '',
  status: 1,
  hireDate: '',
}

export default function EditTeacherPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const stateTeacher = (location.state as { teacher?: Teacher } | null)?.teacher

  const [loading, setLoading] = useState(!stateTeacher)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState<FormState>(emptyForm)

  const [subjects, setSubjects] = useState<SubjectRow[]>([])
  const [subjectIdToAssign, setSubjectIdToAssign] = useState<number | ''>('')
  const [assigning, setAssigning] = useState(false)
  const [assignError, setAssignError] = useState('')
  const [assignSuccess, setAssignSuccess] = useState('')

  useEffect(() => {
    let alive = true
    getCourses()
      .then(res => {
        if (!alive) return
        if (res?.status === 'success' && Array.isArray(res.data)) {
          setSubjects(res.data)
        }
      })
      .catch(() => {
        if (!alive) return
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const load = async () => {
      if (stateTeacher) {
        setForm({
          userName: stateTeacher.userName ?? '',
          email: stateTeacher.email ?? '',
          firstName: stateTeacher.firstName ?? '',
          lastName: stateTeacher.lastName ?? '',
          dob: '',
          gender: '',
          phone: stateTeacher.phone ?? '',
          city: stateTeacher.city ?? '',
          status: 1,
          hireDate: stateTeacher.hireDate ?? '',
        })
        setLoading(false)
      }

      if (!id) {
        setError('Invalid teacher id')
        setLoading(false)
        return
      }

      try {
        const res = await getTeacher(Number(id))
        if (res.status === 'success' && res.data) {
          const d = res.data
          setForm({
            userName: d.userName ?? '',
            email: d.email ?? '',
            firstName: d.firstName ?? '',
            lastName: d.lastName ?? '',
            dob: (d as { dob?: string }).dob ?? '',
            gender: (d as { gender?: string }).gender ?? '',
            phone: d.phone ?? '',
            city: d.city ?? '',
            status: (d as { status?: number }).status ?? 1,
            hireDate: d.hireDate ?? '',
          })
        } else {
          setError(res.message ?? 'Failed to load teacher')
        }
      } catch {
        setError('Server error')
      } finally {
        setLoading(false)
      }
    }
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stateTeacher only for first paint
  }, [id])

  const handleAssignSubject = async () => {
    if (!id || subjectIdToAssign === '') return
    setAssigning(true)
    setAssignError('')
    setAssignSuccess('')
    try {
      const res = (await assignTeacherSubject({
        teacherId: Number(id),
        subjectId: Number(subjectIdToAssign),
      })) as { status?: string; message?: string }
      if (res?.status === 'success') {
        setAssignSuccess(res.message ?? 'Subject assigned to teacher')
        setSubjectIdToAssign('')
      } else {
        setAssignError(res?.message ?? 'Assignment failed')
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      setAssignError(msg ?? 'Assignment failed')
    } finally {
      setAssigning(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    if (name === 'status') setForm({ ...form, status: Number(value) })
    else setForm({ ...form, [name]: value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSaving(true)
    setError('')
    setSuccess('')

    const payload: Parameters<typeof updateTeacher>[1] = {
      userName: form.userName,
      email: form.email,
      firstName: form.firstName || null,
      lastName: form.lastName || null,
      dob: form.dob || null,
      gender: form.gender || null,
      phone: form.phone || null,
      city: form.city || null,
      status: form.status,
      hireDate: form.hireDate || undefined,
    }

    try {
      const res = await updateTeacher(Number(id), payload)
      if (res?.status === 'success') {
        setSuccess('Teacher updated successfully')
        setTimeout(() => navigate('/admin/teachers'), 1200)
      } else {
        setError(res?.message ?? 'Update failed')
      }
    } catch {
      setError('Server error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-40 text-gray-500">
        Loading teacher...
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto bg-white shadow-lg rounded-2xl p-8">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">Edit Teacher</h2>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-100 text-red-700">{error}</div>
      )}
      {success && (
        <div className="mb-4 p-3 rounded-lg bg-green-100 text-green-700">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-5">
        <div>
          <label className="block text-sm text-gray-600 mb-1">Username</label>
          <input
            name="userName"
            value={form.userName}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Email</label>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">First name</label>
          <input
            name="firstName"
            value={form.firstName}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Last name</label>
          <input
            name="lastName"
            value={form.lastName}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">DOB</label>
          <input
            type="date"
            name="dob"
            value={form.dob}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Gender</label>
          <input
            name="gender"
            value={form.gender}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Phone</label>
          <input
            name="phone"
            value={form.phone}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">City</label>
          <input
            name="city"
            value={form.city}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Hire date</label>
          <input
            type="date"
            name="hireDate"
            value={form.hireDate}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Status</label>
          <select
            name="status"
            value={form.status}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value={1}>Active</option>
            <option value={0}>Inactive</option>
          </select>
        </div>
       
        <div className="col-span-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="bg-indigo-600 hover:bg-indigo-700 transition text-white px-6 py-2 rounded-lg shadow-md disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Update Teacher'}
          </button>
        </div>
      </form>

      <div className="mt-10 border-t border-gray-200 pt-8">
        <h3 className="text-lg font-semibold text-gray-800 mb-1">
          Assign subject
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          Link this teacher to a subject they teach (one assignment per action).
        </p>
        {assignSuccess && (
          <div className="mb-3 p-3 rounded-lg bg-green-100 text-green-800 text-sm">
            {assignSuccess}
          </div>
        )}
        {assignError && (
          <div className="mb-3 p-3 rounded-lg bg-red-100 text-red-700 text-sm">
            {assignError}
          </div>
        )}
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label className="block text-sm text-gray-600 mb-1">Subject</label>
            <select
              className="w-full border rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
              value={subjectIdToAssign === '' ? '' : String(subjectIdToAssign)}
              onChange={e => {
                const v = e.target.value
                setSubjectIdToAssign(v === '' ? '' : Number(v))
              }}
              disabled={subjects.length === 0}
            >
              <option value="">
                {subjects.length === 0
                  ? 'No subjects — create subjects first'
                  : 'Select a subject'}
              </option>
              {subjects.map(s => (
                <option key={s.subjectId} value={s.subjectId}>
                  {s.subjectName}
                  {s.subjectCode ? ` (${s.subjectCode})` : ''}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => void handleAssignSubject()}
            disabled={
              assigning || subjectIdToAssign === '' || !id
            }
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg disabled:opacity-50"
          >
            {assigning ? 'Assigning...' : 'Assign subject'}
          </button>
        </div>
      </div>
    </div>
  )
}