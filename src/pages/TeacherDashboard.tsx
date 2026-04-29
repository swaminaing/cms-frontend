import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
import {
  getMyClasses,
  type TeacherClassItem,
  type TeacherClassesResponse,
} from '../api/teacher'
import { getPrograms, type Program } from '../api/program'
import { getProgramSubjects } from '../api/programSubject'
import { startClassSession } from '../api/classSession'
import type { ActiveClassSession } from '../types/classSession'
import type { ActiveAttendanceSession } from '../types/attendanceSession'
import { getActiveSessions, upsertActiveSession } from '../utils/activeSessions'
import { getActiveAttendanceSessions } from '../utils/activeAttendanceSessions'

type SubjectOption = {
  subjectId: number
  subjectName: string
  subjectCode?: string
}

export default function TeacherDashboard() {
  const navigate = useNavigate()
  const [classes, setClasses] = useState<TeacherClassItem[]>([])
  const [subjectsByClassId, setSubjectsByClassId] = useState<
    Record<number, SubjectOption[]>
  >({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [startingClassId, setStartingClassId] = useState<number | null>(null)
  const [subjectByClassId, setSubjectByClassId] = useState<
    Record<number, number | ''>
  >({})
  const [activeSessions, setActiveSessions] = useState<ActiveClassSession[]>(
    () => getActiveSessions()
  )
  const [activeAttendanceByClassSessionId, setActiveAttendanceByClassSessionId] =
    useState<Record<number, ActiveAttendanceSession>>(() =>
      getActiveAttendanceSessions()
    )

  useEffect(() => {
    setActiveSessions(getActiveSessions())
    setActiveAttendanceByClassSessionId(getActiveAttendanceSessions())
  }, [])

  useEffect(() => {
    let mounted = true

    const loadMyClasses = async () => {
      setLoading(true)
      setError('')

      try {
        const res: TeacherClassesResponse = await getMyClasses()
        if (!mounted) return

        if (res.status === 'success') {
          const rows = res.data ?? []
          setClasses(rows)

          const programsRes = (await getPrograms()) as {
            status?: string
            data?: Program[]
          }

          const programs =
            programsRes?.status === 'success' && Array.isArray(programsRes.data)
              ? programsRes.data
              : []

          const programIdByName = new Map<string, number>(
            programs.map(p => [p.programName, Number(p.programId)])
          )

          const classProgramIds = rows.map(row => {
            const rowWithProgram = row as TeacherClassItem & { programId?: number }
            return (
              rowWithProgram.programId ??
              programIdByName.get(row.programName) ??
              null
            )
          })

          const uniqueProgramIds = Array.from(
            new Set(classProgramIds.filter((id): id is number => id != null))
          )

          const programSubjectsResults = await Promise.all(
            uniqueProgramIds.map(async programId => {
              const raw = (await getProgramSubjects(programId)) as {
                status?: string
                data?: Array<Record<string, unknown>>
              }

              const subjects =
                raw?.status === 'success' && Array.isArray(raw.data)
                  ? raw.data
                      .map(row => ({
                        subjectId: Number(row.subjectId ?? 0),
                        subjectName: String(row.subjectName ?? '').trim(),
                        subjectCode:
                          row.subjectCode != null
                            ? String(row.subjectCode).trim()
                            : '',
                      }))
                      .filter(s => s.subjectId > 0 && s.subjectName !== '')
                  : []

              return { programId, subjects }
            })
          )

          const subjectsByProgramId = new Map<number, SubjectOption[]>(
            programSubjectsResults.map(item => [item.programId, item.subjects])
          )

          const nextSubjectsByClassId: Record<number, SubjectOption[]> = {}
          rows.forEach((row, index) => {
            const rowWithProgram = row as TeacherClassItem & { programId?: number }
            const programId =
              rowWithProgram.programId ?? classProgramIds[index] ?? null
            nextSubjectsByClassId[row.classId] =
              programId != null ? subjectsByProgramId.get(programId) ?? [] : []
          })

          setSubjectsByClassId(nextSubjectsByClassId)
        } else {
          setClasses([])
          setSubjectsByClassId({})
          setError(res.message ?? 'Failed to load classes')
        }
      } catch (err: unknown) {
        if (!mounted) return
        const msg =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message ?? 'Failed to load classes'
        setClasses([])
        setSubjectsByClassId({})
        setError(msg)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadMyClasses()

    return () => {
      mounted = false
    }
  }, [])

  const handleStartSession = async (row: TeacherClassItem) => {
    setError('')
    setSuccess('')

    const subjectId = subjectByClassId[row.classId] ?? row.subjectId ?? ''
    if (subjectId === '') {
      setError('Please select a subject before starting the session.')
      return
    }

    setStartingClassId(row.classId)
    
    try {
      const res = (await startClassSession({
        classId: row.classId,
        subjectId: Number(subjectId),
      })) as {
        status?: string
        message?: string
        classSessionId?: number
      }

      if (res?.status !== 'success') {
        setError(res?.message ?? 'Failed to start class session')
        return
      }

      const classSubjects = subjectsByClassId[row.classId] ?? []
      const selectedSubject = classSubjects.find(
        s => s.subjectId === Number(subjectId)
      )

      const activeSession: ActiveClassSession = {
        classSessionId: Number(res.classSessionId),
        classId: row.classId,
        className: row.className,
        programName: row.programName,
        semesterNumber: row.semesterNumber,
        subjectId: Number(subjectId),
        subjectName: selectedSubject?.subjectName,
        startedAtISO: new Date().toISOString(),
      }

      upsertActiveSession(activeSession)
      setActiveSessions(getActiveSessions())

      setSuccess(
        res.message ?? `Class session started for ${row.className}.`
      )
      navigate('/teacher/attendance', { state: { activeSession } })
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to start class session'
      setError(msg)
    } finally {
      setStartingClassId(null)
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">My Classes</h2>

      {loading && <p className="text-gray-500">Loading classes...</p>}

      {!loading && error && <p className="text-red-600">{error}</p>}
      {!loading && !error && success && <p className="text-green-600">{success}</p>}

      {!loading && !error && classes.length === 0 && (
        <p className="text-gray-500">No classes assigned yet.</p>
      )}

      {!loading && activeSessions.length > 0 && (
        <div className="mb-8 space-y-4">
          <div>
            <h3 className="text-xl font-semibold text-gray-800">
              Active Class Sessions
            </h3>
            <p className="mt-1 text-sm text-gray-600">
              QR images for attendance appear here after you start a QR session
              from the attendance page.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {activeSessions.map(session => {
              const attendance =
                activeAttendanceByClassSessionId[session.classSessionId] ?? null

              return (
                <div
                  key={session.classSessionId}
                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-lg font-semibold text-gray-900">
                        {session.className}
                      </h4>
                      <p className="text-sm text-gray-600">
                        {session.programName} | Semester {session.semesterNumber}
                      </p>
                      <p className="mt-1 text-sm text-gray-600">
                        Subject:{' '}
                        <span className="font-medium text-gray-800">
                          {session.subjectName ?? `Subject #${session.subjectId}`}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        navigate('/teacher/attendance', {
                          state: { activeSession: session },
                        })
                      }
                      className="rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
                    >
                      Manage
                    </button>
                  </div>

                  <div className="mt-4 rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                      Class Session
                    </p>
                    <p className="mt-2 text-sm text-slate-700">
                      Session #{session.classSessionId}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      Started {new Date(session.startedAtISO).toLocaleString()}
                    </p>
                  </div>

                  {attendance ? (
                    <div className="mt-4 space-y-3">
                      <div className="flex justify-center rounded-xl border border-emerald-200 bg-white p-4">
                        <QRCodeSVG
                          value={attendance.checkInUrl}
                          size={200}
                          includeMargin
                        />
                      </div>
                      <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
                        <p className="font-medium">Attendance QR is active</p>
                        <p className="mt-1 break-all">
                          Students can scan this QR to open the attendance
                          check-in page.
                        </p>
                        {attendance.expiresAt && (
                          <p className="mt-2">
                            Expires at: {attendance.expiresAt}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
                      No attendance QR yet. Open this session and start a QR
                      session to display a scannable image here.
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {!loading && !error && classes.length > 0 && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {classes.map(c => {
            const classSubjects = subjectsByClassId[c.classId] ?? []
            const selectedSubjectId = subjectByClassId[c.classId] ?? c.subjectId ?? ''

            return (
              <div key={c.classId} className="rounded bg-white p-4 shadow">
                <h3 className="text-lg font-semibold">{c.className}</h3>
                <p className="text-gray-600">{c.programName}</p>
                <p className="text-gray-600">Semester {c.semesterNumber}</p>
                <div className="mt-3">
                  <label className="mb-1 block text-sm font-medium text-gray-600">
                    Subject
                  </label>
                  <select
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
                    value={selectedSubjectId === '' ? '' : String(selectedSubjectId)}
                    onChange={e => {
                      const v = e.target.value
                      setSubjectByClassId(prev => ({
                        ...prev,
                        [c.classId]: v === '' ? '' : Number(v),
                      }))
                    }}
                    disabled={classSubjects.length === 0}
                  >
                    <option value="">
                      {classSubjects.length === 0
                        ? 'No subjects available'
                        : 'Select subject'}
                    </option>
                    {classSubjects.map(s => (
                      <option key={s.subjectId} value={s.subjectId}>
                        {s.subjectName}
                        {s.subjectCode ? ` (${s.subjectCode})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-indigo-700 disabled:opacity-50"
                  onClick={() => void handleStartSession(c)}
                  disabled={startingClassId === c.classId || selectedSubjectId === ''}
                >
                  {startingClassId === c.classId ? 'Starting...' : 'Start Session'}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
