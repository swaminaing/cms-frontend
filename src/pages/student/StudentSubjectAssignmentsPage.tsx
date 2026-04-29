import { Fragment, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import {
  getAssignmentsBySubject,
  type AssignmentItem,
} from '../../api/assignment'
import {
  createAssignmentSubmission,
  getMyAssignmentSubmissions,
  type AssignmentSubmissionItem,
} from '../../api/assignmentSubmission'
import {
  getMyStudentProgramSubjects,
  type MyStudentProgramSubjectItem,
} from '../../api/student'

const ALLOWED_FILE_EXTENSIONS = ['pdf', 'doc', 'docx', 'txt']

function formatDueDate(value: string): string {
  if (!value) return 'N/A'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export default function StudentSubjectAssignmentsPage() {
  const { subjectId } = useParams()
  const numericSubjectId = Number(subjectId)

  const [subject, setSubject] = useState<MyStudentProgramSubjectItem | null>(null)
  const [assignments, setAssignments] = useState<AssignmentItem[]>([])
  const [submissionsByAssignmentId, setSubmissionsByAssignmentId] = useState<
    Record<number, AssignmentSubmissionItem>
  >({})
  const [draftByAssignmentId, setDraftByAssignmentId] = useState<Record<number, string>>(
    {}
  )
  const [fileByAssignmentId, setFileByAssignmentId] = useState<Record<number, File | null>>(
    {}
  )
  const [expandedAssignmentId, setExpandedAssignmentId] = useState<number | null>(null)
  const [submittingAssignmentId, setSubmittingAssignmentId] = useState<number | null>(
    null
  )
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadAssignments = async () => {
    setLoading(true)
    setError('')
    setSuccess('')

    if (!Number.isFinite(numericSubjectId) || numericSubjectId <= 0) {
      setError('Invalid subject id.')
      setLoading(false)
      return
    }

    try {
      const [subjectsRes, assignmentsRes, submissionsRes] = await Promise.all([
        getMyStudentProgramSubjects(),
        getAssignmentsBySubject(numericSubjectId),
        getMyAssignmentSubmissions(),
      ])

      if (subjectsRes.status !== 'success' || !subjectsRes.data) {
        setSubject(null)
        setAssignments([])
        setSubmissionsByAssignmentId({})
        setError(subjectsRes.message ?? 'Failed to load subject details')
        return
      }

      const matchedSubject =
        subjectsRes.data.subjects.find(item => item.subjectId === numericSubjectId) ??
        null

      if (!matchedSubject) {
        setSubject(null)
        setAssignments([])
        setSubmissionsByAssignmentId({})
        setError('This subject is not part of your enrolled program.')
        return
      }

      if (assignmentsRes.status !== 'success') {
        setSubject(matchedSubject)
        setAssignments([])
        setSubmissionsByAssignmentId({})
        setError(assignmentsRes.message ?? 'Failed to load assignments')
        return
      }

      const submissionMap: Record<number, AssignmentSubmissionItem> = {}
      if (submissionsRes.status === 'success') {
        for (const submission of submissionsRes.data) {
          submissionMap[submission.assignmentId] = submission
        }
      }

      setSubject(matchedSubject)
      setAssignments(assignmentsRes.data)
      setSubmissionsByAssignmentId(submissionMap)
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to load assignments'
      setSubject(null)
      setAssignments([])
      setSubmissionsByAssignmentId({})
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAssignments()
  }, [numericSubjectId])

  const handleSubmit = async (assignmentId: number) => {
    const submissionText = (draftByAssignmentId[assignmentId] ?? '').trim()
    const selectedFile = fileByAssignmentId[assignmentId] ?? null

    setError('')
    setSuccess('')

    if (!submissionText && !selectedFile) {
      setError('Add submission text or choose a file before submitting.')
      return
    }

    setSubmittingAssignmentId(assignmentId)
    try {
      const res = await createAssignmentSubmission({
        assignmentId,
        submissionText,
        file: selectedFile,
      })

      if (res.status === 'success') {
        setSuccess(res.message ?? 'Assignment submitted successfully')
        setDraftByAssignmentId(prev => ({
          ...prev,
          [assignmentId]: '',
        }))
        setFileByAssignmentId(prev => ({
          ...prev,
          [assignmentId]: null,
        }))
        setExpandedAssignmentId(null)
        await loadAssignments()
        return
      }

      setError(res.message ?? 'Failed to submit assignment')
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? 'Failed to submit assignment'
      setError(message)
    } finally {
      setSubmittingAssignmentId(null)
    }
  }

  const handleFileChange = (
    assignmentId: number,
    fileList: FileList | null
  ) => {
    setError('')
    if (!fileList || fileList.length === 0) {
      setFileByAssignmentId(prev => ({
        ...prev,
        [assignmentId]: null,
      }))
      return
    }

    const file = fileList[0]
    const extension = file.name.split('.').pop()?.toLowerCase() ?? ''

    if (!ALLOWED_FILE_EXTENSIONS.includes(extension)) {
      setFileByAssignmentId(prev => ({
        ...prev,
        [assignmentId]: null,
      }))
      setError(
        `Invalid file type. Allowed: ${ALLOWED_FILE_EXTENSIONS.join(', ')}`
      )
      return
    }

    setFileByAssignmentId(prev => ({
      ...prev,
      [assignmentId]: file,
    }))
  }

  const upcomingCount = useMemo(() => {
    const now = Date.now()
    return assignments.filter(item => {
      const time = new Date(item.dueDate).getTime()
      return Number.isFinite(time) && time >= now
    }).length
  }, [assignments])

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">
              Subject Assignments
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              View assignments created for a subject under your enrolled program.
            </p>
          </div>
        </div>

        {!loading && !error && subject && (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-cyan-50 p-4">
              <p className="text-sm text-cyan-700">Subject</p>
              <p className="text-lg font-semibold text-cyan-900">
                {subject.subjectName}
              </p>
              <p className="text-xs text-cyan-700/80">
                {subject.subjectCode || 'No code'}
              </p>
            </div>
            <div className="rounded-lg bg-indigo-50 p-4">
              <p className="text-sm text-indigo-700">Assignments</p>
              <p className="text-3xl font-semibold text-indigo-900">
                {assignments.length}
              </p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-4">
              <p className="text-sm text-emerald-700">Upcoming</p>
              <p className="text-3xl font-semibold text-emerald-900">
                {upcomingCount}
              </p>
            </div>
          </div>
        )}
      </section>

      {!loading && !error && success && (
        <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {success}
          </div>
        </section>
      )}

      {loading && (
        <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
          <p className="text-sm text-slate-500">Loading assignments...</p>
        </section>
      )}

      {!loading && error && (
        <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        </section>
      )}

      {!loading && !error && (
        <section className="rounded-3xl bg-white p-6 shadow-lg ring-1 ring-slate-200">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-slate-100">
                <tr>
                  <th className="px-3 py-2 text-left text-sm font-medium text-slate-700">
                    Title
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-slate-700">
                    Description
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-slate-700">
                    Due Date
                  </th>
                  <th className="px-3 py-2 text-left text-sm font-medium text-slate-700">
                    Submission
                  </th>
                </tr>
              </thead>
              <tbody>
                {assignments.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-slate-500">
                      No assignments found for this subject.
                    </td>
                  </tr>
                ) : (
                  assignments.map(assignment => {
                    const submission = submissionsByAssignmentId[assignment.assignmentId]
                    const isExpanded = expandedAssignmentId === assignment.assignmentId

                    return (
                      <Fragment key={assignment.assignmentId}>
                        <tr
                          className="border-t border-slate-100"
                        >
                          <td className="px-3 py-3 text-sm text-slate-800">
                            <div className="font-medium">{assignment.title}</div>
                            <div className="text-xs text-slate-500">
                              Assignment ID: {assignment.assignmentId}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-sm text-slate-700">
                            <div className="max-w-xl whitespace-pre-wrap">
                              {assignment.description}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-sm text-slate-700">
                            {formatDueDate(assignment.dueDate)}
                          </td>
                          <td className="px-3 py-3 text-sm">
                            {submission ? (
                              <div className="space-y-2">
                                <span
                                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                    submission.status === 'late'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}
                                >
                                  {submission.status}
                                </span>
                                <div className="text-xs text-slate-500">
                                  Submitted {formatDueDate(submission.submittedAt)}
                                </div>
                                {submission.originalFileName && (
                                  <div className="text-xs text-slate-500">
                                    File: {submission.originalFileName}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedAssignmentId(prev =>
                                    prev === assignment.assignmentId
                                      ? null
                                      : assignment.assignmentId
                                  )
                                }
                                className="rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                              >
                                {isExpanded ? 'Cancel' : 'Submit'}
                              </button>
                            )}
                          </td>
                        </tr>

                        {!submission && isExpanded && (
                          <tr>
                            <td
                              colSpan={4}
                              className="border-t border-slate-100 bg-slate-50 px-3 py-4"
                            >
                              <div className="max-w-3xl space-y-3">
                                <label className="block text-sm font-medium text-slate-700">
                                  Submission Text
                                </label>
                                <textarea
                                  rows={5}
                                  value={draftByAssignmentId[assignment.assignmentId] ?? ''}
                                  onChange={e =>
                                    setDraftByAssignmentId(prev => ({
                                      ...prev,
                                      [assignment.assignmentId]: e.target.value,
                                    }))
                                  }
                                  placeholder="Write your assignment submission here"
                                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
                                />
                                <div>
                                  <label className="mb-1 block text-sm font-medium text-slate-700">
                                    Attachment
                                  </label>
                                  <input
                                    type="file"
                                    accept=".pdf,.doc,.docx,.txt"
                                    onChange={e =>
                                      handleFileChange(
                                        assignment.assignmentId,
                                        e.target.files
                                      )
                                    }
                                    className="block w-full text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
                                  />
                                  <p className="mt-1 text-xs text-slate-500">
                                    Allowed file types: PDF, DOC, DOCX, TXT
                                  </p>
                                  {fileByAssignmentId[assignment.assignmentId] && (
                                    <p className="mt-1 text-xs text-slate-600">
                                      Selected file:{' '}
                                      {fileByAssignmentId[assignment.assignmentId]?.name}
                                    </p>
                                  )}
                                </div>
                                <div className="flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => void handleSubmit(assignment.assignmentId)}
                                    disabled={submittingAssignmentId === assignment.assignmentId}
                                    className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white shadow hover:bg-emerald-700 disabled:opacity-60"
                                  >
                                    {submittingAssignmentId === assignment.assignmentId
                                      ? 'Submitting...'
                                      : 'Submit Assignment'}
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
