import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getClass, getTeachersByClass, type ClassRow } from '../../api/class'
import { getStudentsByClass } from '../../api/student'
import type { Student } from '../../types/student'
import type { Teacher } from '../../types/teacher'

type ClassTeacherRow = Teacher & { subjectId?: number; subjectName?: string }

type ClassRes = { status: 'success' | 'error'; message?: string; data?: ClassRow }
type StudentsRes = {
  status: 'success' | 'error'
  message?: string
  data?: Student[]
}
type TeachersRes = {
  status: 'success' | 'error'
  message?: string
  data?: ClassTeacherRow[]
}

function teacherDisplayName(t: Teacher) {
  const name = `${t.firstName ?? ''} ${t.lastName ?? ''}`.trim()
  return name || t.userName
}

export default function ClassDetailsPage() {
  const { id } = useParams()
  const classId = Number(id)

  const [classInfo, setClassInfo] = useState<ClassRow | null>(null)
  const [students, setStudents] = useState<Student[]>([])
  const [teachers, setTeachers] = useState<ClassTeacherRow[]>([])
  const [teachersError, setTeachersError] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!Number.isFinite(classId) || classId <= 0) {
      setError('Invalid class')
      setLoading(false)
      return
    }

    void (async () => {
      setLoading(true)
      setError('')
      setTeachersError('')
      try {
        const [classRes, studentsRes, teachersRes] = await Promise.all([
          getClass(classId) as Promise<ClassRes>,
          getStudentsByClass(classId) as Promise<StudentsRes>,
          getTeachersByClass(classId).catch(() => ({
            status: 'error' as const,
            message: 'Failed to load teachers',
          })) as Promise<TeachersRes>,
        ])

        if (classRes?.status !== 'success' || !classRes.data) {
          setError(classRes?.message ?? 'Failed to load class')
          return
        }
        setClassInfo(classRes.data)

        if (studentsRes?.status === 'success' && Array.isArray(studentsRes.data)) {
          setStudents(studentsRes.data)
        } else {
          setStudents([])
        }

        if (teachersRes?.status === 'success' && Array.isArray(teachersRes.data)) {
          setTeachers(teachersRes.data)
        } else {
          setTeachers([])
          if (teachersRes?.status === 'error') {
            setTeachersError(
              teachersRes.message ?? 'Could not load teachers for this class'
            )
          }
        }
      } catch (err: unknown) {
        const msg = (err as { response?: { data?: { message?: string } } })
          ?.response?.data?.message
        setError(msg || 'Server error')
      } finally {
        setLoading(false)
      }
    })()
  }, [classId])

  if (loading) return <p className="text-gray-500">Loading class details...</p>
  if (error) return <p className="text-red-600">{error}</p>

  return (
  <div className="max-w-6xl mx-auto space-y-6">
    {/* Header */}
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">
          Class Details
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Overview of class, teachers, and students
        </p>
      </div>

      <Link
        to="/admin/classes"
        className="inline-flex items-center rounded-lg border border-slate-300
          bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition"
      >
        ← Back to Classes
      </Link>
    </div>

    {/* Class Summary */}
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="h-2 bg-gradient-to-r from-indigo-600 to-violet-600" />

      <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <p className="text-sm text-slate-500">Class</p>
          <p className="font-medium text-slate-900">
            {classInfo?.className}
          </p>
        </div>
        <div>
          <p className="text-sm text-slate-500">Program</p>
          <p className="font-medium text-slate-900">
            {classInfo?.programName ?? `ID ${classInfo?.programId}`}
          </p>
        </div>
        <div>
          <p className="text-sm text-slate-500">Semester</p>
          <p className="font-medium text-slate-900">
            {classInfo?.semesterNumber != null
              ? `Semester ${classInfo.semesterNumber}`
              : `ID ${classInfo?.semesterId}`}
          </p>
        </div>
      </div>
    </div>

    {/* Teachers Section */}
    <section className="space-y-3">
      <h3 className="text-lg font-semibold text-slate-900">
        Teachers
      </h3>

      {teachersError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-700 text-sm">
          {teachersError}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="min-w-full text-sm hidden md:table">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="px-5 py-3 text-left">Name</th>
              <th className="px-5 py-3 text-left">Username</th>
              <th className="px-5 py-3 text-left">Email</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {teachers.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-5 py-6 text-center text-slate-500">
                  No teachers assigned
                </td>
              </tr>
            ) : (
              teachers.map(t => (
                <tr key={`${t.teacherId}-${t.subjectId ?? 'x'}`}>
                  <td className="px-5 py-4 font-medium text-slate-900">
                    {teacherDisplayName(t)}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {t.userName}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {t.email}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y">
          {teachers.map(t => (
            <div key={t.teacherId} className="p-4">
              <div className="font-medium text-slate-900">
                {teacherDisplayName(t)}
              </div>
              <div className="text-sm text-slate-500">
                {t.userName} · {t.email}
              </div>
            </div>
          ))}

          {teachers.length === 0 && (
            <div className="p-6 text-center text-slate-500">
              No teachers assigned
            </div>
          )}
        </div>
      </div>
    </section>

    {/* Students Section */}
    <section className="space-y-3">
      <h3 className="text-lg font-semibold text-slate-900">
        Students
      </h3>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="min-w-full text-sm hidden md:table">
          <thead className="bg-slate-100 text-slate-600">
            <tr>
              <th className="px-5 py-3 text-left">Username</th>
              <th className="px-5 py-3 text-left">Email</th>
              <th className="px-5 py-3 text-left">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-5 py-6 text-center text-slate-500">
                  No students in this class
                </td>
              </tr>
            ) : (
              students.map(s => (
                <tr key={s.studentId}>
                  <td className="px-5 py-4 font-medium text-slate-900">
                    {s.userName}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {s.email}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium
                        ${
                          s.userStatus === 1
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                    >
                      {s.userStatus === 1 ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y">
          {students.map(s => (
            <div key={s.studentId} className="p-4 space-y-1">
              <div className="font-medium text-slate-900">
                {s.userName}
              </div>
              <div className="text-sm text-slate-500">
                {s.email}
              </div>
              <span
                className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium
                  ${
                    s.userStatus === 1
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
              >
                {s.userStatus === 1 ? 'Active' : 'Inactive'}
              </span>
            </div>
          ))}

          {students.length === 0 && (
            <div className="p-6 text-center text-slate-500">
              No students in this class
            </div>
          )}
        </div>
      </div>
    </section>
  </div>
)

}