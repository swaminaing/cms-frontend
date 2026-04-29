import { useEffect, useMemo, useState } from 'react'
import { getSubjects } from '../../api/course'
import { getTeachers } from '../../api/teacher'
import {
  getSubjectsByTeacher,
  getTeachersBySubject,
} from '../../api/teacherSubject'
import type { SubjectRow } from '../../types/course'
import type { Teacher } from '../../types/teacher'

function teacherLabel(t: Teacher) {
  const name = `${t.firstName ?? ''} ${t.lastName ?? ''}`.trim()
  return name || t.userName
}

export default function TeacherSubjectRelationsPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [subjects, setSubjects] = useState<SubjectRow[]>([])

  const [teacherId, setTeacherId] = useState<number | ''>('')
  const [subjectId, setSubjectId] = useState<number | ''>('')

  const [subjectsForTeacher, setSubjectsForTeacher] = useState<SubjectRow[]>([])
  const [teachersForSubject, setTeachersForSubject] = useState<Teacher[]>([])

  const [leftLoading, setLeftLoading] = useState(false)
  const [rightLoading, setRightLoading] = useState(false)
  const [leftError, setLeftError] = useState('')
  const [rightError, setRightError] = useState('')

  useEffect(() => {
    let alive = true
    Promise.all([getTeachers(), getSubjects()])
      .then(([tRes, sRes]) => {
        if (!alive) return
        const tr = tRes as { status?: string; data?: Teacher[] }
        if (tr?.status === 'success' && Array.isArray(tr.data)) {
          setTeachers(tr.data)
        }
        if (sRes?.status === 'success' && Array.isArray(sRes.data)) {
          setSubjects(sRes.data)
        }
      })
      .catch(() => {
        if (!alive) return
      })
    return () => {
      alive = false
    }
  }, [])

  const selectedTeacher = useMemo(
    () => teachers.find(t => t.teacherId === teacherId),
    [teachers, teacherId]
  )
  const selectedSubject = useMemo(
    () => subjects.find(s => s.subjectId === subjectId),
    [subjects, subjectId]
  )

  const loadSubjectsByTeacher = async () => {
    if (teacherId === '') return
    setLeftLoading(true)
    setLeftError('')
    try {
      const res = await getSubjectsByTeacher(Number(teacherId))
      if (res.status === 'success') {
        setSubjectsForTeacher(res.data ?? [])
      } else {
        setSubjectsForTeacher([])
        setLeftError(res.message ?? 'Failed to load subjects for teacher')
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      setSubjectsForTeacher([])
      setLeftError(msg ?? 'Failed to load subjects for teacher')
    } finally {
      setLeftLoading(false)
    }
  }

  const loadTeachersBySubject = async () => {
    if (subjectId === '') return
    setRightLoading(true)
    setRightError('')
    try {
      const res = await getTeachersBySubject(Number(subjectId))
      if (res.status === 'success') {
        setTeachersForSubject(res.data ?? [])
      } else {
        setTeachersForSubject([])
        setRightError(res.message ?? 'Failed to load teachers for subject')
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      setTeachersForSubject([])
      setRightError(msg ?? 'Failed to load teachers for subject')
    } finally {
      setRightLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Teacher Subject Relations</h2>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded bg-white p-5 shadow space-y-4">
          <h3 className="text-lg font-semibold">Subjects by Teacher</h3>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="mb-1 block text-sm text-gray-600">Teacher</label>
              <select
                className="w-full rounded border px-3 py-2 bg-white"
                value={teacherId === '' ? '' : String(teacherId)}
                onChange={e => {
                  const v = e.target.value
                  setTeacherId(v === '' ? '' : Number(v))
                }}
              >
                <option value="">Select teacher</option>
                {teachers.map(t => (
                  <option key={t.teacherId} value={t.teacherId}>
                    {teacherLabel(t)} ({t.email})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => void loadSubjectsByTeacher()}
              disabled={teacherId === '' || leftLoading}
              className="rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
            >
              {leftLoading ? 'Loading...' : 'Load'}
            </button>
          </div>
          {selectedTeacher && (
            <p className="text-sm text-gray-600">
              Teacher: <span className="font-medium">{teacherLabel(selectedTeacher)}</span>
            </p>
          )}
          {leftError && (
            <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {leftError}
            </div>
          )}
          <div className="rounded border overflow-hidden">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">Subject</th>
                  <th className="px-4 py-2 text-left">Code</th>
                  <th className="px-4 py-2 text-left">Credit Hours</th>
                </tr>
              </thead>
              <tbody>
                {subjectsForTeacher.map(s => (
                  <tr key={s.subjectId} className="border-t">
                    <td className="px-4 py-2">{s.subjectName}</td>
                    <td className="px-4 py-2">{s.subjectCode || '-'}</td>
                    <td className="px-4 py-2">{s.creditHours}</td>
                  </tr>
                ))}
                {subjectsForTeacher.length === 0 && !leftLoading && (
                  <tr className="border-t">
                    <td colSpan={3} className="px-4 py-3 text-center text-gray-500">
                      No subjects found for this teacher
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded bg-white p-5 shadow space-y-4">
          <h3 className="text-lg font-semibold">Teachers by Subject</h3>
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="mb-1 block text-sm text-gray-600">Subject</label>
              <select
                className="w-full rounded border px-3 py-2 bg-white"
                value={subjectId === '' ? '' : String(subjectId)}
                onChange={e => {
                  const v = e.target.value
                  setSubjectId(v === '' ? '' : Number(v))
                }}
              >
                <option value="">Select subject</option>
                {subjects.map(s => (
                  <option key={s.subjectId} value={s.subjectId}>
                    {s.subjectName}
                    {s.subjectCode ? ` (${s.subjectCode})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => void loadTeachersBySubject()}
              disabled={subjectId === '' || rightLoading}
              className="rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
            >
              {rightLoading ? 'Loading...' : 'Load'}
            </button>
          </div>
          {selectedSubject && (
            <p className="text-sm text-gray-600">
              Subject: <span className="font-medium">{selectedSubject.subjectName}</span>
            </p>
          )}
          {rightError && (
            <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {rightError}
            </div>
          )}
          <div className="rounded border overflow-hidden">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">Teacher</th>
                  <th className="px-4 py-2 text-left">Username</th>
                  <th className="px-4 py-2 text-left">Email</th>
                </tr>
              </thead>
              <tbody>
                {teachersForSubject.map(t => (
                  <tr key={t.teacherId} className="border-t">
                    <td className="px-4 py-2">{teacherLabel(t)}</td>
                    <td className="px-4 py-2">{t.userName}</td>
                    <td className="px-4 py-2">{t.email}</td>
                  </tr>
                ))}
                {teachersForSubject.length === 0 && !rightLoading && (
                  <tr className="border-t">
                    <td colSpan={3} className="px-4 py-3 text-center text-gray-500">
                      No teachers found for this subject
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
