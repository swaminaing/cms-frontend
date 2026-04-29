import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import {
  getMyTeacherSubjects,
  type TeacherSubjectItem,
} from '../../api/teacher'

export default function TeacherSubjectsPage() {
  const [subjects, setSubjects] = useState<TeacherSubjectItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    const loadSubjects = async () => {
      setLoading(true)
      setError('')

      try {
        const res = await getMyTeacherSubjects()
        if (!mounted) return

        if (res.status === 'success') {
          setSubjects(res.data ?? [])
          return
        }

        setSubjects([])
        setError(res.message ?? 'Failed to load subjects')
      } catch (err: unknown) {
        if (!mounted) return
        const message =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message ?? 'Failed to load subjects'
        setSubjects([])
        setError(message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadSubjects()

    return () => {
      mounted = false
    }
  }, [])

  const totalCredits = useMemo(() => {
    return subjects.reduce(
      (sum, subject) => sum + Number(subject.creditHours ?? 0),
      0
    )
  }, [subjects])

  return (
    <div className="space-y-6">
      <section className="rounded bg-white p-6 shadow">
        <h2 className="text-2xl font-semibold">My Subjects</h2>
        <p className="mt-2 text-sm text-gray-600">
          Subjects currently assigned to the logged-in teacher account.
        </p>

        {!loading && !error && (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-indigo-50 p-4">
              <p className="text-sm text-indigo-700">Assigned Subjects</p>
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
        <section className="rounded bg-white p-6 shadow">
          <p className="text-gray-500">Loading subjects...</p>
        </section>
      )}

      {!loading && error && (
        <section className="rounded bg-white p-6 shadow">
          <p className="text-red-600">{error}</p>
        </section>
      )}

      {!loading && !error && (
        <section className="rounded bg-white p-6 shadow">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">
                    Subject
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">
                    Code
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">
                    Credit Hours
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {subjects.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-gray-500">
                      No subjects assigned yet.
                    </td>
                  </tr>
                ) : (
                  subjects.map(subject => (
                    <tr key={subject.subjectId} className="border-t">
                      <td className="px-3 py-3 text-sm text-gray-800">
                        <div className="font-medium">{subject.subjectName}</div>
                        <div className="text-xs text-gray-500">
                          Subject ID: {subject.subjectId}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-sm text-gray-700">
                        {subject.subjectCode || 'N/A'}
                      </td>
                      <td className="px-3 py-3 text-sm text-gray-700">
                        {subject.creditHours ?? 0}
                      </td>
                      <td className="px-3 py-3 text-sm">
                        <div className="flex flex-wrap gap-2">
                          <Link
                            to={`/teacher/subjects/${subject.subjectId}/students`}
                            className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                          >
                            View Students
                          </Link>
                          <Link
                            to={`/teacher/subjects/${subject.subjectId}/assignments`}
                            className="rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                          >
                            View Assignments
                          </Link>
                          <Link
                            to={`/teacher/assignments/create?subjectId=${subject.subjectId}`}
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                          >
                            Create Assignment
                          </Link>
                        </div>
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
