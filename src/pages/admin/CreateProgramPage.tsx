import { useState } from 'react'
import { useNavigate } from 'react-router'
import { createProgram } from '../../api/program'

export default function CreateProgramPage() {
  const [programName, setProgramName] = useState('')
  const [durationYear, setDurationYear] = useState<number | ''>('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!programName || !durationYear) {
      setError('All fields are required')
      return
    }

    try {
      await createProgram({
        programName,
        durationYear: Number(durationYear),
      })
      navigate('/admin/programs')
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create program')
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">
          Create Program
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Define a new academic program and its duration
        </p>
      </div>

      {/* Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Accent bar */}
        <div className="h-2 bg-gradient-to-r from-indigo-600 to-violet-600" />

        <div className="p-6 sm:p-8 space-y-6">
          {/* Error */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Program Name */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Program name
              </label>
              <input
                value={programName}
                onChange={e => setProgramName(e.target.value)}
                placeholder="e.g. Bachelor of Computer Science"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm
                           focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20
                           outline-none transition"
              />
            </div>

            {/* Duration */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Duration (years)
              </label>
              <input
                type="number"
                min={1}
                value={durationYear}
                onChange={e =>
                  setDurationYear(e.target.value === '' ? '' : Number(e.target.value))
                }
                placeholder="e.g. 4"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm
                           focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20
                           outline-none transition"
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => navigate('/admin/programs')}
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
                Create Program
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
``