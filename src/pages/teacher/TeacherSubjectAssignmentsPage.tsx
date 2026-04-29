import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  getAssignmentsBySubject,
  type AssignmentItem,
} from '../../api/assignment'
import {
  getMyTeacherSubjects,
  type TeacherSubjectItem,
} from '../../api/teacher'

function formatDueDate(value: string): string {
  if (!value) return 'N/A'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export default function TeacherSubjectAssignmentsPage() {
  const { subjectId } = useParams()
  const numericSubjectId = Number(subjectId)

  const [subject, setSubject] = useState<TeacherSubjectItem | null>(null)
  const [assignments, setAssignments] = useState<AssignmentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    const loadAssignments = async () => {
      setLoading(true)
      setError('')

      if (!Number.isFinite(numericSubjectId) || numericSubjectId <= 0) {
        setError('Invalid subject id.')
        setLoading(false)
        return
      }

      try {
        const [subjectsRes, assignmentsRes] = await Promise.all([
          getMyTeacherSubjects(),
          getAssignmentsBySubject(numericSubjectId),
        ])

        if (!mounted) return

        if (subjectsRes.status !== 'success') {
          setSubject(null)
          setAssignments([])
          setError(subjectsRes.message ?? 'Failed to load subject details')
          return
        }

        const matchedSubject =
          subjectsRes.data.find(s => s.subjectId === numericSubjectId) ?? null

        if (!matchedSubject) {
          setSubject(null)
          setAssignments([])
          setError('This subject is not assigned to your account.')
          return
        }

        if (assignmentsRes.status !== 'success') {
          setSubject(matchedSubject)
          setAssignments([])
          setError(assignmentsRes.message ?? 'Failed to load assignments')
          return
        }

        setSubject(matchedSubject)
        setAssignments(assignmentsRes.data)
      } catch (err: unknown) {
        if (!mounted) return
        const message =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message ?? 'Failed to load assignments'
        setSubject(null)
        setAssignments([])
        setError(message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadAssignments()

    return () => {
      mounted = false
    }
  }, [numericSubjectId])

  const nextDue = useMemo(() => {
    return assignments[0]?.dueDate ? formatDueDate(assignments[0].dueDate) : 'N/A'
  }, [assignments])

  return (
    <div className="space-y-6">
      <section className="rounded bg-white p-6 shadow">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">Subject Assignments</h2>
            <p className="mt-2 text-sm text-gray-600">
              View all assignments created under a specific subject.
            </p>
          </div>

          {subject && (
            <Link
              to={`/teacher/assignments/create?subjectId=${subject.subjectId}`}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-indigo-700"
            >
              Create Assignment
            </Link>
          )}
        </div>

        {!loading && !error && subject && (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-indigo-50 p-4">
              <p className="text-sm text-indigo-700">Subject</p>
              <p className="text-lg font-semibold text-indigo-900">
                {subject.subjectName}
              </p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-4">
              <p className="text-sm text-emerald-700">Assignments</p>
              <p className="text-3xl font-semibold text-emerald-900">
                {assignments.length}
              </p>
            </div>
            <div className="rounded-lg bg-amber-50 p-4">
              <p className="text-sm text-amber-700">Next Due</p>
              <p className="text-lg font-semibold text-amber-900">{nextDue}</p>
            </div>
          </div>
        )}
      </section>

      {loading && (
        <section className="rounded bg-white p-6 shadow">
          <p className="text-gray-500">Loading assignments...</p>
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
                    Title
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">
                    Description
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">
                    Due Date
                  </th>
                </tr>
              </thead>
              <tbody>
                {assignments.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-3 py-6 text-center text-gray-500">
                      No assignments found for this subject.
                    </td>
                  </tr>
                ) : (
                  assignments.map(assignment => (
                    <tr key={assignment.assignmentId} className="border-t">
                      <td className="px-3 py-3 text-sm text-gray-800">
                        <div className="font-medium">{assignment.title}</div>
                        <div className="text-xs text-gray-500">
                          Assignment ID: {assignment.assignmentId}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-sm text-gray-700">
                        <div className="max-w-xl whitespace-pre-wrap">
                          {assignment.description}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-sm text-gray-700">
                        {formatDueDate(assignment.dueDate)}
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
