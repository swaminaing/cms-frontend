import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { deleteClass, getClasses, type ClassRow } from '../../api/class'

type ClassesResponse = {
  status: 'success' | 'error'
  message?: string
  data?: ClassRow[]
}

export default function ClassListPage() {
  const [items, setItems] = useState<ClassRow[]>([])
  const [error, setError] = useState('')

  const load = async () => {
    setError('')
    try {
      const res = (await getClasses()) as ClassesResponse
      if (res?.status === 'success' && Array.isArray(res.data)) {
        setItems(res.data)
      } else {
        setItems([])
        setError(res?.message ?? 'Failed to load classes')
      }
    } catch {
      setItems([])
      setError('Failed to load classes')
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const handleDelete = async (classId: number) => {
    if (!confirm('Delete this class? This may fail if it is already in use.')) return
    try {
      await deleteClass(classId)
      await load()
    } catch {
      setError('Cannot delete class (it may be in use)')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-semibold text-slate-900">
          Classes
        </h2>

        <Link
          to="/admin/classes/create"
          className="inline-flex items-center justify-center rounded-lg
            bg-gradient-to-r from-indigo-600 to-violet-600
            px-4 py-2 text-sm font-medium text-white
            shadow hover:from-indigo-700 hover:to-violet-700 transition"
        >
          + Create Class
        </Link>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Table Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-gradient-to-r from-slate-50 to-slate-100">
            <tr>
              <th className="px-5 py-3 text-left font-medium text-slate-600">
                Class
              </th>
              <th className="px-5 py-3 text-left font-medium text-slate-600">
                Program
              </th>
              <th className="px-5 py-3 text-left font-medium text-slate-600">
                Semester
              </th>
              <th className="px-5 py-3 text-right font-medium text-slate-600">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {items.map(c => (
              <tr
                key={c.classId}
                className="hover:bg-slate-50 transition"
              >
                <td className="px-5 py-4 font-medium text-slate-900">
                  {c.className}
                </td>

                <td className="px-5 py-4">
                  <span className="inline-flex items-center rounded-full
                    bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                    {c.programName ?? `ID ${c.programId}`}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <span className="inline-flex items-center rounded-full
                    bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    {c.semesterNumber != null
                      ? `Semester ${c.semesterNumber}`
                      : `ID ${c.semesterId}`}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <div className="flex justify-end gap-4 text-sm">
                    <Link
                      to={`/admin/classes/${c.classId}/edit`}
                      className="text-indigo-600 hover:text-indigo-800"
                    >
                      Edit
                    </Link>

                    <Link
                      to={`/admin/classes/${c.classId}/details`}
                      className="text-slate-600 hover:text-slate-800"
                    >
                      View
                    </Link>

                    <button
                      type="button"
                      onClick={() => void handleDelete(c.classId)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {items.length === 0 && (
              <tr>
                <td colSpan={4}>
                  <div className="py-12 text-center text-slate-500">
                    No classes found
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
