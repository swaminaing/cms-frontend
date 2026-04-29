import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import { createAssignment } from '../../api/assignment'
import {
  getMyTeacherSubjects,
  type TeacherSubjectItem,
} from '../../api/teacher'

type FormState = {
  subjectId: number | ''
  title: string
  description: string
  dueDate: string
}

const emptyForm: FormState = {
  subjectId: '',
  title: '',
  description: '',
  dueDate: '',
}

export default function TeacherCreateAssignmentPage() {
  const location = useLocation()
  const preselectedSubjectId = useMemo(() => {
    const params = new URLSearchParams(location.search)
    const raw = params.get('subjectId')
    if (!raw) return ''

    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : ''
  }, [location.search])

  const [subjects, setSubjects] = useState<TeacherSubjectItem[]>([])
  const [form, setForm] = useState<FormState>({
    ...emptyForm,
    subjectId: preselectedSubjectId,
  })
  const [loadingSubjects, setLoadingSubjects] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    setForm(prev => ({
      ...prev,
      subjectId: preselectedSubjectId,
    }))
  }, [preselectedSubjectId])

  useEffect(() => {
    let mounted = true

    const loadSubjects = async () => {
      setLoadingSubjects(true)
      setError('')

      try {
        const res = await getMyTeacherSubjects()
        if (!mounted) return

        if (res.status === 'success') {
          const nextSubjects = res.data ?? []
          setSubjects(nextSubjects)
          if (
            preselectedSubjectId !== '' &&
            !nextSubjects.some(subject => subject.subjectId === preselectedSubjectId)
          ) {
            setForm(prev => ({ ...prev, subjectId: '' }))
          }
          return
        }

        setSubjects([])
        setError(res.message ?? 'Failed to load your assigned subjects')
      } catch (err: unknown) {
        if (!mounted) return
        const message =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message ?? 'Failed to load your assigned subjects'
        setSubjects([])
        setError(message)
      } finally {
        if (mounted) setLoadingSubjects(false)
      }
    }

    void loadSubjects()

    return () => {
      mounted = false
    }
  }, [preselectedSubjectId])

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target

    if (name === 'subjectId') {
      setForm(prev => ({
        ...prev,
        subjectId: value === '' ? '' : Number(value),
      }))
      return
    }

    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (
      form.subjectId === '' ||
      !form.title.trim() ||
      !form.description.trim() ||
      !form.dueDate
    ) {
      setError('Subject, title, description, and due date are required.')
      return
    }

    setSaving(true)
    try {
      const res = await createAssignment({
        subjectId: Number(form.subjectId),
        title: form.title.trim(),
        description: form.description.trim(),
        dueDate: form.dueDate,
      })

      if (res.status === 'success') {
        setSuccess(res.message ?? 'Assignment created successfully')
        setForm(prev => ({
          ...emptyForm,
          subjectId: prev.subjectId,
        }))
        return
      }

      setError(res.message ?? 'Failed to create assignment')
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to create assignment'
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded bg-white p-6 shadow">
        <h2 className="text-2xl font-semibold">Create Assignment</h2>
        <p className="mt-2 text-sm text-gray-600">
          Create an assignment under one of the subjects assigned to you.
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

        {loadingSubjects ? (
          <p className="text-gray-500">Loading your subjects...</p>
        ) : subjects.length === 0 ? (
          <p className="text-gray-600">
            No assigned subjects found. You can only create assignments for
            subjects assigned to your account.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5">
            <div>
              <label className="mb-1 block text-sm text-gray-600">Subject</label>
              <select
                name="subjectId"
                value={form.subjectId === '' ? '' : String(form.subjectId)}
                onChange={handleInputChange}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select subject</option>
                {subjects.map(subject => (
                  <option key={subject.subjectId} value={subject.subjectId}>
                    {subject.subjectName}
                    {subject.subjectCode ? ` (${subject.subjectCode})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm text-gray-600">Title</label>
              <input
                name="title"
                value={form.title}
                onChange={handleInputChange}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Assignment title"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm text-gray-600">
                Description
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleInputChange}
                rows={6}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Assignment instructions"
              />
            </div>

            <div className="max-w-sm">
              <label className="mb-1 block text-sm text-gray-600">Due date</label>
              <input
                type="datetime-local"
                name="dueDate"
                value={form.dueDate}
                onChange={handleInputChange}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-6 py-2 text-white shadow hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? 'Creating...' : 'Create Assignment'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
