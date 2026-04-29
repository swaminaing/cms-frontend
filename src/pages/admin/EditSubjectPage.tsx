import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { getSubjects, updateCourse, type SaveSubjectRequest } from '../../api/course'
import { getSemesters } from '../../api/lookup'
import type { SubjectRow } from '../../types/course'
import type { Semester } from '../../types/semester'

export default function EditSubjectPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const subjectId = Number(id)

  const [subjectName, setSubjectName] = useState('')
  const [subjectCode, setSubjectCode] = useState('')
  const [creditHours, setCreditHours] = useState<number | ''>('')
  const [semesterId, setSemesterId] = useState<number | ''>('')
  const [semesters, setSemesters] = useState<Semester[]>([])

  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [lookupError, setLookupError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    getSemesters()
      .then(res => {
        if (!alive) return
        if (res?.status === 'success') setSemesters(res.data ?? [])
        else setLookupError('Could not load semesters')
      })
      .catch(() => {
        if (!alive) return
        setLookupError('Could not load semesters')
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!Number.isFinite(subjectId) || subjectId <= 0) {
      setLoadError('Invalid subject')
      setLoading(false)
      return
    }
    void (async () => {
      setLoadError('')
      setLoading(true)
      try {
        const res = await getSubjects()
        if (res?.status !== 'success' || !Array.isArray(res.data)) {
          setLoadError('Failed to load subjects')
          return
        }
        const row = res.data.find((s: SubjectRow) => s.subjectId === subjectId)
        if (!row) {
          setLoadError('Subject not found')
          return
        }
        setSubjectName(row.subjectName)
        setSubjectCode(row.subjectCode)
        setCreditHours(
          Number.isFinite(row.creditHours) ? row.creditHours : ''
        )
        setSemesterId(row.semesterId)
      } catch {
        setLoadError('Failed to load subject')
      } finally {
        setLoading(false)
      }
    })()
  }, [subjectId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveError('')
    const name = subjectName.trim()
    const code = subjectCode.trim()
    if (!name) {
      setSaveError('Subject name is required')
      return
    }
    if (!code) {
      setSaveError('Subject code is required')
      return
    }
    if (creditHours === '' || !Number.isFinite(Number(creditHours))) {
      setSaveError('Credit hours is required')
      return
    }
    if (semesterId === '' || !Number.isFinite(Number(semesterId))) {
      setSaveError('Semester is required')
      return
    }

    const payload: SaveSubjectRequest = {
      subjectName: name,
      subjectCode: code,
      creditHours: Number(creditHours),
      semesterId: Number(semesterId),
    }

    try {
      const res = (await updateCourse(subjectId, payload)) as {
        status?: string
        message?: string
      }
      if (res?.status === 'error') {
        setSaveError(res.message ?? 'Failed to update subject')
        return
      }
      navigate('/admin/subjects')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      setSaveError(msg ?? 'Failed to update subject')
    }
  }

  if (loadError) {
    return (
      <div className="max-w-xl">
        <h2 className="mb-4 text-2xl font-semibold">Edit Subject</h2>
        <p className="text-red-600">{loadError}</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="max-w-xl">
        <h2 className="mb-4 text-2xl font-semibold">Edit Subject</h2>
        <p className="text-gray-500">Loading...</p>
      </div>
    )
  }

  return (
  <div className="max-w-2xl mx-auto space-y-6">
    {/* Header */}
    <div>
      <h2 className="text-2xl font-semibold text-slate-900">
        Edit Subject
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Update subject information and semester assignment
      </p>
    </div>

    {/* Card */}
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Accent bar */}
      <div className="h-2 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600" />

      <div className="p-6 sm:p-8 space-y-6">
        {/* Alerts */}
        {lookupError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-700">
            {lookupError}
          </div>
        )}

        {saveError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-600">
            {saveError}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Subject Info */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
              Subject Information
            </h3>

            {/* Subject Name */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Subject name
              </label>
              <input
                value={subjectName}
                onChange={e => setSubjectName(e.target.value)}
                placeholder="e.g. Data Structures"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm
                  focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20
                  outline-none transition"
              />
            </div>

            {/* Subject Code */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Subject code
              </label>
              <input
                value={subjectCode}
                onChange={e => setSubjectCode(e.target.value)}
                placeholder="e.g. CS201"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm
                  focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20
                  outline-none transition"
              />
            </div>
          </div>

          {/* Academic Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
              Academic Details
            </h3>

            {/* Credit Hours */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Credit hours
              </label>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={creditHours}
                onChange={e =>
                  setCreditHours(
                    e.target.value === '' ? '' : Number(e.target.value)
                  )
                }
                placeholder="e.g. 3"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm
                  focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20
                  outline-none transition"
              />
            </div>

            {/* Semester */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Semester
              </label>
              <select
                value={semesterId === '' ? '' : String(semesterId)}
                onChange={e =>
                  setSemesterId(
                    e.target.value === '' ? '' : Number(e.target.value)
                  )
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm
                  focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20
                  outline-none transition"
              >
                <option value="">Select semester</option>
                {semesters.map(s => (
                  <option key={s.semesterId} value={s.semesterId}>
                    Semester {s.semesterNumber}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-6">
            <button
              type="button"
              onClick={() => navigate('/admin/subjects')}
              className="rounded-lg px-4 py-2 text-sm text-slate-600
                hover:bg-slate-100 transition"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600
                px-6 py-2.5 text-sm font-medium text-white
                hover:from-indigo-700 hover:to-violet-700
                transition shadow"
            >
              Update Subject
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
)

}
