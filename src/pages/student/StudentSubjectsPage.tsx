import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import {
  getMyStudentProgram,
  getMyStudentProgramSubjects,
  type MyStudentProgram,
  type MyStudentProgramSubjectItem,
} from '../../api/student'

function electiveLabel(value: MyStudentProgramSubjectItem['isElective']): string {
  return Number(value ?? 0) === 1 ? 'Elective' : 'Core'
}

function electiveTone(value: MyStudentProgramSubjectItem['isElective']): string {
  return Number(value ?? 0) === 1
    ? 'bg-amber-100 text-amber-800'
    : 'bg-emerald-100 text-emerald-800'
}

export default function StudentSubjectsPage() {
  const [program, setProgram] = useState<MyStudentProgram | null>(null)
  const [subjects, setSubjects] = useState<MyStudentProgramSubjectItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadSubjects = async () => {
    setLoading(true)
    setError('')

    try {
      const [programRes, subjectsRes] = await Promise.all([
        getMyStudentProgram(),
        getMyStudentProgramSubjects(),
      ])

      if (programRes.status === 'success' && programRes.data) {
        setProgram(programRes.data)
      } else {
        setProgram(null)
      }

      if (subjectsRes.status === 'success' && subjectsRes.data) {
        setSubjects(subjectsRes.data.subjects ?? [])
      } else {
        setSubjects([])
        setError(subjectsRes.message ?? 'Failed to load program subjects')
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to load program subjects'
      setSubjects([])
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadSubjects()
  }, [])

  const totalCredits = useMemo(() => {
    return subjects.reduce((sum, subject) => sum + Number(subject.creditHours ?? 0), 0)
  }, [subjects])

  const electiveCount = useMemo(() => {
    return subjects.filter(subject => Number(subject.isElective ?? 0) === 1).length
  }, [subjects])

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">My Subjects</h2>
            <p className="mt-2 text-sm text-slate-600">
              Subjects available under your enrolled program.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadSubjects()}
            disabled={loading}
            className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {!loading && !error && (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-cyan-50 p-4">
              <p className="text-sm text-cyan-700">Program</p>
              <p className="text-lg font-semibold text-cyan-900">
                {program?.programName ?? 'N/A'}
              </p>
            </div>
            <div className="rounded-lg bg-indigo-50 p-4">
              <p className="text-sm text-indigo-700">Subjects</p>
              <p className="text-3xl font-semibold text-indigo-900">
                {subjects.length}
              </p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-4">
              <p className="text-sm text-emerald-700">Total Credit Hours</p>
              <p className="text-3xl font-semibold text-emerald-900">
                {totalCredits}
              </p>
            </div>
          </div>
        )}
      </section>

      {loading && (
        <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
          <p className="text-sm text-slate-500">Loading subjects...</p>
        </section>
      )}

      {!loading && error && (
        <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        </section>
      )}

      {!loading && !error && (
        <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="text-xl font-semibold text-slate-900">Program Subjects</h3>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              {electiveCount} elective{electiveCount === 1 ? '' : 's'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-slate-100">
                <tr>
                  <th className="px-3 py-2 text-left text-sm font-medium text-slate-700">
                    Subject
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-slate-700">
                    Code
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-slate-700">
                    Credit Hours
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-slate-700">
                    Type
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-slate-700">
                    Assignments
                  </th>
                </tr>
              </thead>
              <tbody>
                {subjects.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                      No subjects found under your program.
                    </td>
                  </tr>
                ) : (
                  subjects.map(subject => (
                    <tr key={subject.subjectId} className="border-t border-slate-100">
                      <td className="px-3 py-3 text-sm text-slate-800">
                        <div className="font-medium">{subject.subjectName}</div>
                        <div className="text-xs text-slate-500">
                          Subject ID: {subject.subjectId}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-sm text-slate-700">
                        {subject.subjectCode || 'N/A'}
                      </td>
                      <td className="px-3 py-3 text-sm text-slate-700">
                        {subject.creditHours ?? 0}
                      </td>
                      <td className="px-3 py-3 text-sm">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${electiveTone(
                            subject.isElective
                          )}`}
                        >
                          {electiveLabel(subject.isElective)}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-sm">
                        <Link
                          to={`/student/subjects/${subject.subjectId}/assignments`}
                          className="rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                        >
                          View Assignments
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
