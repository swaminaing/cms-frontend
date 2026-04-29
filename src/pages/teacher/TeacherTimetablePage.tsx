import { useEffect, useMemo, useState } from 'react'
import { getMyClasses, type TeacherClassItem } from '../../api/teacher'
import { getMyTeacherTimetable, type TimetableRow } from '../../api/timetable'

const DAY_ORDER = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

function formatTime(value: string): string {
  if (!value) return 'N/A'

  const [hours, minutes] = value.split(':')
  if (hours == null || minutes == null) return value

  const date = new Date()
  date.setHours(Number(hours), Number(minutes), 0, 0)

  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export default function TeacherTimetablePage() {
  const [rows, setRows] = useState<TimetableRow[]>([])
  const [myClasses, setMyClasses] = useState<TeacherClassItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true

    const loadTimetable = async () => {
      setLoading(true)
      setError('')

      try {
        const [classesRes, timetableRes] = await Promise.all([
          getMyClasses(),
          getMyTeacherTimetable(),
        ])

        if (!mounted) return

        if (classesRes.status !== 'success') {
          setMyClasses([])
          setRows([])
          setError(classesRes.message ?? 'Failed to load your assigned classes')
          return
        }

        if (timetableRes.status !== 'success') {
          setMyClasses(classesRes.data ?? [])
          setRows([])
          setError(timetableRes.message ?? 'Failed to load timetable')
          return
        }

        const sortedRows = [...timetableRes.data].sort((a, b) => {
          const dayDiff =
            DAY_ORDER.indexOf(a.dayOfWeek) - DAY_ORDER.indexOf(b.dayOfWeek)
          if (dayDiff !== 0) return dayDiff
          return a.startTime.localeCompare(b.startTime)
        })

        setMyClasses(classesRes.data ?? [])
        setRows(sortedRows)
      } catch (err: unknown) {
        if (!mounted) return
        const message =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message ?? 'Failed to load timetable'
        setMyClasses([])
        setRows([])
        setError(message)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadTimetable()

    return () => {
      mounted = false
    }
  }, [])

  const groupedRows = useMemo(() => {
    return DAY_ORDER.map(day => ({
      day,
      entries: rows.filter(row => row.dayOfWeek === day),
    })).filter(group => group.entries.length > 0)
  }, [rows])

  const uniqueClassCount = useMemo(() => {
    return new Set(rows.map(row => String(row.className).trim())).size
  }, [rows])

  return (
    <div className="space-y-6">
      <section className="rounded bg-white p-6 shadow">
        <h2 className="text-2xl font-semibold">My Timetable</h2>
        <p className="mt-2 text-sm text-gray-600">
          This page displays the timetable for the currently logged-in teacher.
        </p>

        {!loading && !error && (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-indigo-50 p-4">
              <p className="text-sm text-indigo-700">Timetable Rows</p>
              <p className="text-3xl font-semibold text-indigo-900">{rows.length}</p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-4">
              <p className="text-sm text-emerald-700">Assigned Classes</p>
              <p className="text-3xl font-semibold text-emerald-900">
                {myClasses.length}
              </p>
            </div>
            <div className="rounded-lg bg-amber-50 p-4">
              <p className="text-sm text-amber-700">Classes In Timetable</p>
              <p className="text-3xl font-semibold text-amber-900">
                {uniqueClassCount}
              </p>
            </div>
          </div>
        )}
      </section>

      {loading && (
        <section className="rounded bg-white p-6 shadow">
          <p className="text-gray-500">Loading timetable...</p>
        </section>
      )}

      {!loading && error && (
        <section className="rounded bg-white p-6 shadow">
          <p className="text-red-600">{error}</p>
        </section>
      )}

      {!loading && !error && rows.length === 0 && (
        <section className="rounded bg-white p-6 shadow">
          <p className="text-gray-600">
            No timetable rows were found for this teacher yet.
          </p>
        </section>
      )}

      {!loading && !error && groupedRows.length > 0 && (
        <section className="space-y-4">
          {groupedRows.map(group => (
            <div key={group.day} className="rounded bg-white p-6 shadow">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="text-xl font-semibold">{group.day}</h3>
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                  {group.entries.length} session{group.entries.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">
                        Time
                      </th>
                      <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">
                        Class
                      </th>
                      <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">
                        Subject
                      </th>
                      <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">
                        Room
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.entries.map(row => (
                      <tr key={row.timetableId} className="border-t">
                        <td className="px-3 py-3 text-sm text-gray-700">
                          {formatTime(row.startTime)} - {formatTime(row.endTime)}
                        </td>
                        <td className="px-3 py-3 text-sm text-gray-700">
                          <div className="font-medium text-gray-900">{row.className}</div>
                        </td>
                        <td className="px-3 py-3 text-sm text-gray-700">
                          <div className="font-medium text-gray-900">
                            {row.subjectName}
                          </div>
                          {row.subjectCode && (
                            <div className="text-xs text-gray-500">
                              {row.subjectCode}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-sm text-gray-700">
                          {row.room || 'TBA'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
