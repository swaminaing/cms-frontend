import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { createClass, type SaveClassRequest } from '../../api/class'
import { getPrograms, getSemesters } from '../../api/lookup'
import type { Program } from '../../types/program'
import type { Semester } from '../../types/semester'

export default function CreateClassPage() {
  const navigate = useNavigate()
  const [className, setClassName] = useState('')
  const [programId, setProgramId] = useState<number | ''>('')
  const [semesterId, setSemesterId] = useState<number | ''>('')
  const [programs, setPrograms] = useState<Program[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [lookupError, setLookupError] = useState('')
  const [error, setError] = useState('')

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const name = className.trim()
    if (!name) return setError('Class name is required')
    if (programId === '') return setError('Program is required')
    if (semesterId === '') return setError('Semester is required')

    const payload: SaveClassRequest = {
      className: name,
      programId: Number(programId),
      semesterId: Number(semesterId),
    }

    try {
      const res = (await createClass(payload)) as { status?: string; message?: string }
      if (res?.status === 'error') {
        setError(res.message ?? 'Failed to create class')
        return
      }
      navigate('/admin/classes')
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })
          ?.response?.data?.message ?? 'Failed to create class'
      )
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">
          Create Class
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Add a new class and assign it to a program and semester
        </p>
      </div>

      {/* Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Accent header */}
        <div className="h-2 bg-gradient-to-r from-indigo-600 to-violet-600" />

        <div className="p-6 sm:p-8 space-y-6">
          {/* Errors */}
          {lookupError && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
              {lookupError}
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Class Name */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Class name
              </label>
              <input
                value={className}
                onChange={e => setClassName(e.target.value)}
                placeholder="e.g. Computer Science - A"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm
                           focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20
                           outline-none transition"
              />
            </div>

            {/* Program */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Program
              </label>
              <select
                value={programId === '' ? '' : String(programId)}
                onChange={e => setProgramId(e.target.value === '' ? '' : Number(e.target.value))}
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
                onChange={e => setSemesterId(e.target.value === '' ? '' : Number(e.target.value))}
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

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4">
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
                           px-5 py-2 text-sm font-medium text-white
                           hover:from-indigo-700 hover:to-violet-700
                           transition shadow"
              >
                Create Class
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
``