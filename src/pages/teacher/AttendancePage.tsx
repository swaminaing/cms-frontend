import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
import {
  endAttendanceSession,
  startAttendanceSession,
  type AttendanceSessionResponse,
} from '../../api/attendanceSession'
import { endClassSession } from '../../api/classSession'
import type { ActiveClassSession } from '../../types/classSession'
import type { ActiveAttendanceSession } from '../../types/attendanceSession'
import { getActiveSessions, removeActiveSession } from '../../utils/activeSessions'
import {
  getActiveAttendanceSessions,
  removeActiveAttendanceSession,
  upsertActiveAttendanceSession,
} from '../../utils/activeAttendanceSessions'

function formatElapsed(startedAtISO: string): string {
  const startedAt = new Date(startedAtISO).getTime()
  if (!Number.isFinite(startedAt)) return 'N/A'

  const diffMs = Math.max(Date.now() - startedAt, 0)
  const totalSeconds = Math.floor(diffMs / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)

  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

function normalizeAttendanceRes(
  res: AttendanceSessionResponse,
  fallbackClassSessionId: number
): ActiveAttendanceSession | null {
  if (
    res.status !== 'success' ||
    !res.attendanceSessionId ||
    !res.qrToken
  ) {
    return null
  }

  return {
    attendanceSessionId: Number(res.attendanceSessionId),
    classSessionId: Number(res.classSessionId ?? fallbackClassSessionId),
    qrToken: String(res.qrToken),
    checkInUrl:
      res.checkInUrl ??
      `${window.location.origin}/student/check-in?token=${encodeURIComponent(
        String(res.qrToken)
      )}`,
    expiresIn: res.expiresIn,
    expiresAt: res.expiresAt,
  }
}

export default function AttendancePage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [endingSessionId, setEndingSessionId] = useState<number | null>(null)
  const [startingAttendance, setStartingAttendance] = useState(false)
  const [endingAttendance, setEndingAttendance] = useState(false)
  const [attendanceByClassSessionId, setAttendanceByClassSessionId] = useState<
    Record<number, ActiveAttendanceSession>
  >(() => getActiveAttendanceSessions())

  const initialSessions = useMemo(() => {
    const list = getActiveSessions()
    if (list.length > 0) return list

    const fromState = (location.state as { activeSession?: ActiveClassSession })
      ?.activeSession
    if (fromState) return [fromState]

    return []
  }, [location.state])

  const [sessions, setSessions] = useState<ActiveClassSession[]>(initialSessions)
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(
    initialSessions[0]?.classSessionId ?? null
  )

  const activeSession = useMemo(
    () =>
      sessions.find(s => s.classSessionId === selectedSessionId) ??
      sessions[0] ??
      null,
    [selectedSessionId, sessions]
  )

  const activeAttendance =
    activeSession != null
      ? attendanceByClassSessionId[activeSession.classSessionId] ?? null
      : null

  const handleEndSession = async () => {
    if (!activeSession) return

    setError('')
    setSuccess('')
    setEndingSessionId(activeSession.classSessionId)

    try {
      const res = (await endClassSession(activeSession.classSessionId)) as {
        status?: 'success' | 'error'
        message?: string
      }

      if (res?.status !== 'success') {
        setError(res?.message ?? 'Failed to end class session')
        return
      }

      const nextSessions = removeActiveSession(activeSession.classSessionId)
      setSessions(nextSessions)
      setSelectedSessionId(nextSessions[0]?.classSessionId ?? null)
      setSuccess(res.message ?? 'Class session ended')
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to end class session'
      setError(msg)
    } finally {
      setEndingSessionId(null)
    }
  }

  const handleStartAttendance = async () => {
    if (!activeSession) return

    setError('')
    setSuccess('')
    setStartingAttendance(true)

    try {
      const res = await startAttendanceSession(activeSession.classSessionId)
      const parsed = normalizeAttendanceRes(res, activeSession.classSessionId)

      if (!parsed) {
        setError(res.message ?? 'Failed to start attendance session')
        return
      }

      setAttendanceByClassSessionId(prev => {
        const next = {
          ...prev,
          [activeSession.classSessionId]: parsed,
        }
        upsertActiveAttendanceSession(parsed)
        return next
      })
      setSuccess('Attendance QR session started.')
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to start attendance session'
      setError(msg)
    } finally {
      setStartingAttendance(false)
    }
  }

  const handleEndAttendance = async () => {
    if (!activeSession || !activeAttendance) return

    setError('')
    setSuccess('')
    setEndingAttendance(true)

    try {
      const res = await endAttendanceSession(activeAttendance.attendanceSessionId)
      if (res.status !== 'success') {
        setError(res.message ?? 'Failed to end attendance session')
        return
      }

      setAttendanceByClassSessionId(() => {
        const next = removeActiveAttendanceSession(activeSession.classSessionId)
        return next
      })
      setSuccess(res.message ?? 'Attendance session ended')
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to end attendance session'
      setError(msg)
    } finally {
      setEndingAttendance(false)
    }
  }

  if (!activeSession) {
    return (
      <div className="rounded bg-white p-6 shadow">
        <h2 className="text-2xl font-semibold mb-2">Attendance</h2>
        <p className="text-gray-600 mb-4">
          No active class session found. Start a class session first.
        </p>
        <button
          type="button"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-indigo-700"
          onClick={() => navigate('/teacher')}
        >
          Back to My Classes
        </button>
      </div>
    )
  }

  const elapsed = formatElapsed(activeSession.startedAtISO)
  const checkInToken = activeAttendance?.qrToken ?? ''
  const checkInUrl = activeAttendance?.checkInUrl ?? ''

  return (
    <div className="space-y-6">
      {error && <p className="text-red-600">{error}</p>}
      {!error && success && <p className="text-green-600">{success}</p>}

      <div className="rounded bg-white p-6 shadow">
        <h2 className="text-2xl font-semibold mb-3">In-Progress Sessions</h2>
        <p className="text-gray-600 mb-4">
          Select an active class session to manage attendance.
        </p>
        <div className="space-y-2">
          {sessions.map(s => {
            const selected = s.classSessionId === activeSession.classSessionId
            return (
              <button
                key={s.classSessionId}
                type="button"
                className={`w-full rounded border px-4 py-3 text-left ${
                  selected
                    ? 'border-indigo-600 bg-indigo-50'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
                onClick={() => {
                  setError('')
                  setSuccess('')
                  setSelectedSessionId(s.classSessionId)
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium">{s.className}</div>
                  <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800">
                    In Progress
                  </span>
                </div>
                <div className="mt-1 text-sm text-gray-600">
                  {s.programName} | Semester {s.semesterNumber} | Session #
                  {s.classSessionId}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div className="rounded bg-white p-6 shadow space-y-2">
        <h2 className="text-2xl font-semibold">Active Class Session</h2>
        <p><span className="font-medium">Session ID:</span> {activeSession.classSessionId}</p>
        <p><span className="font-medium">Class:</span> {activeSession.className}</p>
        <p><span className="font-medium">Program:</span> {activeSession.programName}</p>
        <p><span className="font-medium">Semester:</span> {activeSession.semesterNumber}</p>
        <p><span className="font-medium">Subject:</span> {activeSession.subjectName ?? `Subject #${activeSession.subjectId}`}</p>
        <p><span className="font-medium">Elapsed:</span> {elapsed}</p>
      </div>

      <div className="rounded bg-white p-6 shadow">
        <h3 className="text-lg font-semibold mb-3">Attendance QR Session</h3>
        {!activeAttendance && (
          <p className="text-gray-600 mb-4">
            Attendance QR is not active for this class session.
          </p>
        )}
        {activeAttendance && (
          <div className="space-y-3 mb-4">
            <div className="flex justify-center rounded-lg border border-gray-200 bg-white p-4">
              <QRCodeSVG value={checkInUrl} size={220} includeMargin />
            </div>
            <p><span className="font-medium">Attendance Session ID:</span> {activeAttendance.attendanceSessionId}</p>
            <p><span className="font-medium">QR Token:</span> <code>{checkInToken}</code></p>
            <p className="break-all">
              <span className="font-medium">Check-in URL:</span> <code>{checkInUrl}</code>
            </p>
            {activeAttendance.expiresAt && (
              <p><span className="font-medium">Expires At:</span> {activeAttendance.expiresAt}</p>
            )}
            {!activeAttendance.expiresAt && activeAttendance.expiresIn && (
              <p><span className="font-medium">Expires In:</span> {activeAttendance.expiresIn}</p>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-emerald-700 disabled:opacity-60"
            onClick={() => void handleStartAttendance()}
            disabled={startingAttendance || endingAttendance}
          >
            {startingAttendance ? 'Starting QR...' : 'Start QR Session'}
          </button>

          <button
            type="button"
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-rose-700 disabled:opacity-60"
            onClick={() => void handleEndAttendance()}
            disabled={!activeAttendance || startingAttendance || endingAttendance}
          >
            {endingAttendance ? 'Ending QR...' : 'End QR Session'}
          </button>

          <button
            type="button"
            className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-medium text-white shadow hover:bg-slate-800 disabled:opacity-60"
            onClick={() => void handleEndSession()}
            disabled={endingSessionId === activeSession.classSessionId}
          >
            {endingSessionId === activeSession.classSessionId ? 'Ending Class...' : 'End Class Session'}
          </button>
        </div>
      </div>
    </div>
  )
}
