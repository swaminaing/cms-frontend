import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { deleteCourse, getSubjects } from '../../api/course'
import { getSemesters } from '../../api/lookup'
import type { SubjectRow } from '../../types/course'
import type { Semester } from '../../types/semester'

export default function SubjectsListPage() {
  const [subjects, setSubjects] = useState<SubjectRow[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [error, setError] = useState('')

  const semesterLabel = useMemo(() => {
    const m = new Map<number, string>()
    for (const s of semesters) {
      m.set(s.semesterId, `Semester ${s.semesterNumber}`)
    }
    return m
  }, [semesters])

  const load = useCallback(async () => {
    setError('')
    try {
      const [listRes, semRes] = await Promise.all([
        getSubjects(),
        getSemesters().catch(() => null),
      ])

      if (semRes?.status === 'success') setSemesters(semRes.data ?? [])

      if (listRes.status === 'success' && Array.isArray(listRes.data)) {
        setSubjects(listRes.data)
      } else {
        setError(listRes.message ?? 'Failed to load subjects')
        setSubjects([])
      }
    } catch {
      setError('Failed to load subjects')
      setSubjects([])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this subject? It may affect programs that use it.')) return
    try {
      await deleteCourse(id)
      await load()
    } catch {
      setError('Cannot delete subject (it may be in use)')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">
            Subjects
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Manage subjects and their semester assignment
          </p>
        </div>

        <Link
          to="/admin/subjects/create"
          className="inline-flex items-center justify-center rounded-lg
          bg-gradient-to-r from-indigo-600 to-violet-600
          px-4 py-2 text-sm font-medium text-white
          shadow hover:from-indigo-700 hover:to-violet-700 transition"
        >
          + Create Subject
        </Link>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* ===== Desktop / Tablet Table ===== */}
      <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-gradient-to-r from-slate-50 to-slate-100">
            <tr>
              <th className="px-5 py-3 text-left font-medium text-slate-600">Name</th>
              <th className="px-5 py-3 text-left font-medium text-slate-600">Code</th>
              <th className="px-5 py-3 text-left font-medium text-slate-600">Credit Hours</th>
              <th className="px-5 py-3 text-left font-medium text-slate-600">Semester</th>
              <th className="px-5 py-3 text-right font-medium text-slate-600">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {subjects.map(s => (
              <tr key={s.subjectId} className="hover:bg-slate-50 transition">
                <td className="px-5 py-4 font-medium text-slate-900">
                  {s.subjectName}
                </td>

                <td className="px-5 py-4 text-slate-600">
                  {s.subjectCode || '—'}
                </td>

                <td className="px-5 py-4">
                  <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                    {s.creditHours} hrs
                  </span>
                </td>

                <td className="px-5 py-4">
                  <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    {semesterLabel.get(s.semesterId) ?? `ID ${s.semesterId}`}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <div className="flex justify-end gap-4">
                    <Link
                      to={`/admin/subjects/${s.subjectId}/edit`}
                      className="text-indigo-600 hover:text-indigo-800"
                    >
                      Edit
                    </Link>

                    <button
                      onClick={() => handleDelete(s.subjectId)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {subjects.length === 0 && (
              <tr>
                <td colSpan={5} className="py-12 text-center text-slate-500">
                  No subjects found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ===== Mobile Card View ===== */}
      <div className="md:hidden space-y-4">
        {subjects.map(s => (
          <div
            key={s.subjectId}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
          >
            <div>
              <h3 className="font-semibold text-slate-900">
                {s.subjectName}
              </h3>
              <p className="text-sm text-slate-500">
                {s.subjectCode || 'No code'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-indigo-50 px-2 py-1 text-indigo-700">
                {s.creditHours} hrs
              </span>
              <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">
                {semesterLabel.get(s.semesterId) ?? `ID ${s.semesterId}`}
              </span>
            </div>

            <div className="flex justify-end gap-4 pt-2">
              <Link
                to={`/admin/subjects/${s.subjectId}/edit`}
                className="text-sm text-indigo-600"
              >
                Edit
              </Link>
              <button
                onClick={() => handleDelete(s.subjectId)}
                className="text-sm text-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        ))}

        {subjects.length === 0 && (
          <div className="rounded-lg border border-slate-200 bg-white p-6 text-center text-slate-500">
            No subjects found
          </div>
        )}
      </div>
    </div>
  )
}