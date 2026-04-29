import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import ConfirmModal from '../../components/ConfirmModal'
import { getPrograms } from '../../api/program'
import {
  addSubjectToProgram,
  getAllSubjects,
  getProgramSubjects,
  removeSubjectFromProgram,
  type Subject,
} from '../../api/programSubject'
import type { Program } from '../../api/program'

type ApiResponse<T> = {
  status: 'success' | 'error'
  message?: string
  data?: T
}

export default function ProgramSubjectsPage() {
  const { id } = useParams()
  const programIdFromUrl = Number(id)

  const [programs, setPrograms] = useState<Program[]>([])
  const [selectedProgramId, setSelectedProgramId] = useState<number>(
    Number.isFinite(programIdFromUrl) ? programIdFromUrl : 0
  )

  const [items, setItems] = useState<Subject[]>([])
  const [allSubjects, setAllSubjects] = useState<Subject[]>([])
  const [subjectIdToAdd, setSubjectIdToAdd] = useState<number | ''>('')

  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [selectedRemoveId, setSelectedRemoveId] = useState<number | null>(null)

  const selectedProgram = useMemo(
    () => programs.find(p => p.programId === selectedProgramId),
    [programs, selectedProgramId]
  )

  const load = async (pid: number) => {
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      const [progRes, listRes, allRes] = await Promise.all([
        getPrograms(),
        getProgramSubjects(pid),
        getAllSubjects().catch(() => ({ status: 'error' })), // optional if endpoint missing
      ])

      if (progRes?.status === 'success') setPrograms(progRes.data ?? [])

      const typedList = listRes as ApiResponse<Subject[]>
      if (typedList?.status === 'success') setItems(typedList.data ?? [])
      else setItems([])

      const typedAll = allRes as ApiResponse<Subject[]>
      if (typedAll?.status === 'success') setAllSubjects(typedAll.data ?? [])
      else setAllSubjects([])
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Server error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!selectedProgramId) return
    void load(selectedProgramId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProgramId])

  const handleAdd = async () => {
    if (!selectedProgramId || subjectIdToAdd === '') return
    setAdding(true)
    setError('')
    setSuccess('')
    try {
      const res = (await addSubjectToProgram({
        programId: selectedProgramId,
        subjectId: Number(subjectIdToAdd),
      })) as ApiResponse<unknown>

      if (res?.status === 'success') {
        setSuccess(res?.message ?? 'Subject added to program')
        setSubjectIdToAdd('')
        await load(selectedProgramId)
      } else {
        setError(res?.message ?? 'Failed to add subject')
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Server error')
    } finally {
      setAdding(false)
    }
  }

  const handleConfirmRemove = async () => {
    if (!selectedProgramId || selectedRemoveId == null) return
    setRemoving(true)
    setError('')
    setSuccess('')
    try {
      const res = (await removeSubjectFromProgram(
        selectedProgramId,
        selectedRemoveId
      )) as ApiResponse<unknown>

      if (res?.status === 'success') {
        setSuccess(res?.message ?? 'Subject removed from program')
        setSelectedRemoveId(null)
        await load(selectedProgramId)
      } else {
        setError(res?.message ?? 'Failed to remove subject')
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Server error')
    } finally {
      setRemoving(false)
    }
  }

  return (
  <div className="max-w-6xl mx-auto space-y-6">
    {/* Header */}
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h2 className="text-3xl font-semibold text-slate-900">
          Program Subjects
        </h2>
        {selectedProgram && (
          <p className="mt-1 text-sm text-slate-500">
            Program:&nbsp;
            <span className="font-medium text-slate-700">
              {selectedProgram.programName}
            </span>
          </p>
        )}
      </div>

      <Link
        to="/admin/programs"
        className="inline-flex items-center justify-center rounded-lg
          border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700
          hover:bg-slate-50 transition"
      >
        ← Back to Programs
      </Link>
    </div>

    {/* Alerts */}
    {success && (
      <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
        {success}
      </div>
    )}
    {error && (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
        {error}
      </div>
    )}

    {/* Controls Card */}
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="h-2 bg-gradient-to-r from-indigo-600 to-violet-600" />

      <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Program Select */}
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">
            Program
          </label>
          <select
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 bg-white
              focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 outline-none"
            value={String(selectedProgramId)}
            onChange={e => setSelectedProgramId(Number(e.target.value))}
          >
            <option value="0" disabled>
              Select program
            </option>
            {programs.map(p => (
              <option key={p.programId} value={p.programId}>
                {p.programName}
              </option>
            ))}
          </select>
        </div>

        {/* Add Subject */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-600 mb-1">
            Add subject to program
          </label>
          <div className="flex gap-2">
            <select
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2.5 bg-white
                focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 outline-none"
              value={subjectIdToAdd === '' ? '' : String(subjectIdToAdd)}
              onChange={e =>
                setSubjectIdToAdd(
                  e.target.value === '' ? '' : Number(e.target.value)
                )
              }
              disabled={allSubjects.length === 0}
            >
              <option value="">
                {allSubjects.length === 0
                  ? 'No subjects available'
                  : 'Select subject'}
              </option>
              {allSubjects.map(s => (
                <option key={s.subjectId} value={s.subjectId}>
                  {s.subjectName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleAdd}
              disabled={adding || subjectIdToAdd === '' || !selectedProgramId}
              className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white
                hover:bg-indigo-700 disabled:opacity-60 transition"
            >
              {adding ? 'Adding…' : 'Add'}
            </button>
          </div>
        </div>
      </div>
    </div>

    {/* Subjects List */}
    {loading ? (
      <div className="py-10 text-center text-slate-500">
        Loading subjects…
      </div>
    ) : (
      <>
        {/* Desktop Table */}
        <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="px-5 py-3 text-left font-medium">
                  Subject
                </th>
                <th className="px-5 py-3 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-5 py-8 text-slate-500">
                    No subjects assigned to this program.
                  </td>
                </tr>
              ) : (
                items.map(s => (
                  <tr key={s.subjectId} className="hover:bg-slate-50 transition">
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {s.subjectName}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => setSelectedRemoveId(s.subjectId)}
                        className="text-sm font-medium text-red-600 hover:text-red-800"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-4">
          {items.map(s => (
            <div
              key={s.subjectId}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="font-semibold text-slate-900">
                {s.subjectName}
              </div>

              <div className="flex justify-end pt-3">
                <button
                  onClick={() => setSelectedRemoveId(s.subjectId)}
                  className="text-sm font-medium text-red-600"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}

          {items.length === 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-6 text-center text-slate-500">
              No subjects assigned to this program.
            </div>
          )}
        </div>
      </>
    )}

    {/* Confirm Modal */}
    {selectedRemoveId !== null && (
      <ConfirmModal
        title="Remove Subject"
        message="Remove this subject from the program?"
        onCancel={() => (removing ? null : setSelectedRemoveId(null))}
        onConfirm={handleConfirmRemove}
      />
    )}
  </div>
)

}