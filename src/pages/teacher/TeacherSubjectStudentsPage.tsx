import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  getMyTeacherSubjects,
  getStudentsByTeacherSubject,
  type TeacherSubjectItem,
  type TeacherSubjectStudentItem,
} from '../../api/teacher'

function displayName(student: TeacherSubjectStudentItem): string {
  const fullName = `${student.firstName ?? ''} ${student.lastName ?? ''}`.trim()
  return fullName || student.userName
}

export default function TeacherSubjectStudentsPage() {
  const { subjectId } = useParams()
  const numericSubjectId = Number(subjectId)

  const [subject, setSubject] = useState<TeacherSubjectItem | null>(null)
  const [students, setStudents] = useState<TeacherSubjectStudentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    const loadStudents = async () => {
      setLoading(true)
      setError('')

      if (!Number.isFinite(numericSubjectId) || numericSubjectId <= 0) {
        setError('Invalid subject id.')
        setLoading(false)
        return
      }

      try {
        const [subjectsRes, studentsRes] = await Promise.all([
          getMyTeacherSubjects(),
          getStudentsByTeacherSubject(numericSubjectId),
        ])

        if (!mounted) return

        if (subjectsRes.status !== 'success') {
          setSubject(null)
          setStudents([])
          setError(subjectsRes.message ?? 'Failed to load subject details')
          return
        }

        const matchedSubject =
          subjectsRes.data.find(item => item.subjectId === numericSubjectId) ?? null

        if (!matchedSubject) {
          setSubject(null)
          setStudents([])
          setError('This subject is not assigned to your account.')
          return
        }

        if (studentsRes.status !== 'success') {
          setSubject(matchedSubject)
          setStudents([])
          setError(studentsRes.message ?? 'Failed to load students')
          return
        }

        setSubject(matchedSubject)
        setStudents(studentsRes.data)
      } catch (err: unknown) {
        if (!mounted) return
        const message =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message ?? 'Failed to load students'
        setSubject(null)
        setStudents([])
        setError(message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadStudents()

    return () => {
      mounted = false
    }
  }, [numericSubjectId])

  const uniqueEmails = useMemo(() => {
    return new Set(students.map(student => student.email.trim().toLowerCase())).size
  }, [students])

  return (
    <div className="space-y-6">
      <section className="rounded bg-white p-6 shadow">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">Students By Subject</h2>
            <p className="mt-2 text-sm text-gray-600">
              View active students associated with one of your assigned subjects.
            </p>
          </div>

          {subject && (
            <div className="flex flex-wrap gap-2">
              <Link
                to={`/teacher/subjects/${subject.subjectId}/assignments`}
                className="rounded-lg border border-indigo-200 px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
              >
                View Assignments
              </Link>
              <Link
                to={`/teacher/assignments/create?subjectId=${subject.subjectId}`}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-indigo-700"
              >
                Create Assignment
              </Link>
            </div>
          )}
        </div>

        {!loading && !error && subject && (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-indigo-50 p-4">
              <p className="text-sm text-indigo-700">Subject</p>
              <p className="text-lg font-semibold text-indigo-900">
                {subject.subjectName}
              </p>
              <p className="text-xs text-indigo-700/80">
                {subject.subjectCode || 'No code'}
              </p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-4">
              <p className="text-sm text-emerald-700">Students</p>
              <p className="text-3xl font-semibold text-emerald-900">
                {students.length}
              </p>
            </div>
            <div className="rounded-lg bg-amber-50 p-4">
              <p className="text-sm text-amber-700">Unique Emails</p>
              <p className="text-3xl font-semibold text-amber-900">
                {uniqueEmails}
              </p>
            </div>
          </div>
        )}
      </section>

      {loading && (
        <section className="rounded bg-white p-6 shadow">
          <p className="text-gray-500">Loading students...</p>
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
                    Student
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">
                    Username
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">
                    Email
                  </th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-3 py-6 text-center text-gray-500">
                      No active students found for this subject.
                    </td>
                  </tr>
                ) : (
                  students.map(student => (
                    <tr key={student.studentId} className="border-t">
                      <td className="px-3 py-3 text-sm text-gray-800">
                        <div className="font-medium">{displayName(student)}</div>
                        <div className="text-xs text-gray-500">
                          Student ID: {student.studentId}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-sm text-gray-700">
                        {student.userName}
                      </td>
                      <td className="px-3 py-3 text-sm text-gray-700">
                        {student.email}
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
