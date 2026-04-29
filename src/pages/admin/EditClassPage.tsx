import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import {
  getClass,
  updateClass,
  type ClassRow,
  type SaveClassRequest,
} from '../../api/class'
import { getPrograms, getSemesters } from '../../api/lookup'
import type { Program } from '../../types/program'
import type { Semester } from '../../types/semester'

type ClassResponse = {
  status: 'success' | 'error'
  message?: string
  data?: ClassRow
}

export default function EditClassPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const classId = Number(id)

  const [className, setClassName] = useState('')
  const [programId, setProgramId] = useState<number | ''>('')
  const [semesterId, setSemesterId] = useState<number | ''>('')
  const [programs, setPrograms] = useState<Program[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [lookupError, setLookupError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    Promise.all([getPrograms(), getSemesters()])
      .then(([pRes, sRes]) => {
        if (!alive) return
        if (pRes?.status === 'success' && Array.isArray(pRes.data)) {
          setPrograms(pRes.data)
        } else {
          setLookupError('Could not load programs and semesters')
          return
        }
        if (sRes?.status === 'success' && Array.isArray(sRes.data)) {
          setSemesters(sRes.data)
        } else {
          setLookupError('Could not load programs and semesters')
        }
      })
      .catch(() => {
        if (!alive) return
        setLookupError('Could not load programs and semesters')
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!Number.isFinite(classId) || classId <= 0) {
      setLoadError('Invalid class')
      setLoading(false)
      return
    }
    void (async () => {
      setLoadError('')
      setLoading(true)
      try {
        const res = (await getClass(classId)) as ClassResponse
        if (res?.status !== 'success' || !res.data) {
          setLoadError(res?.message ?? 'Failed to load class')
          return
        }
        setClassName(res.data.className)
        setProgramId(res.data.programId)
        setSemesterId(res.data.semesterId)
      } catch {
        setLoadError('Failed to load class')
      } finally {
        setLoading(false)
      }
    })()
  }, [classId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveError('')

    const name = className.trim()
    if (!name) {
      setSaveError('Class name is required')
      return
    }
    if (programId === '' || !Number.isFinite(Number(programId))) {
      setSaveError('Program is required')
      return
    }
    if (semesterId === '' || !Number.isFinite(Number(semesterId))) {
      setSaveError('Semester is required')
      return
    }

    const payload: SaveClassRequest = {
      className: name,
      programId: Number(programId),
      semesterId: Number(semesterId),
    }

    try {
      const res = (await updateClass(classId, payload)) as {
        status?: string
        message?: string
      }
      if (res?.status === 'error') {
        setSaveError(res.message ?? 'Failed to update class')
        return
      }
      navigate('/admin/classes')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      setSaveError(msg ?? 'Failed to update class')
    }
  }

  if (loadError) {
    return (
      <div className="max-w-xl">
        <h2 className="mb-4 text-2xl font-semibold">Edit Class</h2>
        <p className="text-red-600">{loadError}</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="max-w-xl">
        <h2 className="mb-4 text-2xl font-semibold">Edit Class</h2>
        <p className="text-gray-500">Loading...</p>
      </div>
    )
  }

 
return (
  <div className="max-w-2xl mx-auto space-y-6">
    {/* Header */}
    <div>
      <h2 className="text-2xl font-semibold text-slate-900">
        Edit Class
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Modify the class name and its academic assignment
      </p>
    </div>

    {/* Main Card */}
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Gradient Accent */}
      <div className="h-2 bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600" />

      <div className="p-6 sm:p-8 space-y-6">
        {/* Messages */}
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
          {/* Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
              Class details
            </h3>

            {/* Class Name */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Class name
              </label>
              <input
                value={className}
                onChange={e => setClassName(e.target.value)}
                placeholder="e.g. CS – Year 2 A"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm
                  focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20
                  outline-none transition"
              />
            </div>
          </div>

          {/* Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
              Academic Assignment
            </h3>

            {/* Program */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Program
              </label>
              <select
                value={programId === '' ? '' : String(programId)}
                onChange={e =>
                  setProgramId(e.target.value === '' ? '' : Number(e.target.value))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm
                  focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20
                  outline-none transition"
              >
                <option value="">Select program</option>
                {programs.map(p => (
                  <option key={p.programId} value={p.programId}>
                    {p.programName}
                  </option>
                ))}
              </select>
            </div>

            {/* Semester */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Semester
              </label>
              <select
                value={semesterId === '' ? '' : String(semesterId)}
                onChange={e =>
                  setSemesterId(e.target.value === '' ? '' : Number(e.target.value))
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
              onClick={() => navigate('/admin/classes')}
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
              Update Class
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
)

}
