import { useEffect, useState } from 'react'
import { getMyStudentProgram, type MyStudentProgram } from '../../api/student'

export default function StudentProgramPage() {
  const [program, setProgram] = useState<MyStudentProgram | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadProgram = async () => {
    setLoading(true)
    setError('')

    try {
      const res = await getMyStudentProgram()

      if (res.status === 'success' && res.data) {
        setProgram(res.data)
      } else {
        setProgram(null)
        setError(res.message ?? 'Failed to load your program details')
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to load your program details'
      setProgram(null)
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadProgram()
  }, [])

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">My Program</h2>
            <p className="mt-2 text-sm text-slate-600">
              View the program currently linked to your student account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadProgram()}
            disabled={loading}
            className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {loading ? (
          <p className="mt-5 text-sm text-slate-500">Loading program details...</p>
        ) : error ? (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        ) : !program ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500">
            No program information available.
          </div>
        ) : (
          <div className="mt-5 max-w-2xl rounded-3xl bg-gradient-to-br from-cyan-50 to-emerald-50 p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-700">
              Enrolled Program
            </p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {program.programName}
            </p>
            <div className="mt-4 space-y-1 text-sm text-slate-600">
              <p>Program ID: {program.programId}</p>
              {program.studentId != null && <p>Student ID: {program.studentId}</p>}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
