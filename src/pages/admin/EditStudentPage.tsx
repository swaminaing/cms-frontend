import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router'
import api from '../../api/client'
import { getPrograms, getSemesters, getClasses } from '../../api/lookup'
import type { Program } from '../../types/program'
import type { Semester } from '../../types/semester'
import type { Class as ClassOption } from '../../types/class'

export default function EditStudentPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [programs, setPrograms] = useState<Program[]>([])
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [classes, setClasses] = useState<ClassOption[]>([])

  const [form, setForm] = useState({
    userName: '',
    email: '',
    firstName: '',
    lastName: '',
    programId: 1,
    semesterId: 1,
    classId: 1,
    status: 1,
  })

  useEffect(() => {
    const fetchStudent = async () => {
      try {
        const [studentRes, programsRes, semestersRes, classesRes] = await Promise.all([
          api.get(`/api/students/${id}`),
          getPrograms(),
          getSemesters(),
          getClasses(),
        ])

        if (studentRes.data.status === 'success') {
          setForm({
            ...studentRes.data.data,
            programId: Number(studentRes.data.data.programId ?? 1),
            semesterId: Number(studentRes.data.data.semesterId ?? 1),
            classId: Number(studentRes.data.data.classId ?? 1),
            status: Number(studentRes.data.data.status ?? 1),
          })
        } else {
          setError('Failed to load student')
        }

        if (programsRes?.status === 'success' && Array.isArray(programsRes.data)) {
          setPrograms(programsRes.data)
        }

        if (semestersRes?.status === 'success' && Array.isArray(semestersRes.data)) {
          setSemesters(semestersRes.data)
        }

        if (classesRes?.status === 'success' && Array.isArray(classesRes.data)) {
          setClasses(classesRes.data)
        }
      } catch {
        setError('Server error')
      } finally {
        setLoading(false)
      }
    }

    fetchStudent()
  }, [id])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target

    if (name === 'programId' || name === 'semesterId' || name === 'classId' || name === 'status') {
      setForm({ ...form, [name]: Number(value) })
      return
    }

    setForm({ ...form, [name]: value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const res = await api.put(`/api/students/${id}`, form)
      if (res.data.status === 'success') {
        setSuccess('Student updated successfully 🎉')
        setTimeout(() => navigate('/admin/students'), 1200)
      } else {
        setError(res.data.message || 'Update failed')
      }
    } catch {
      setError('Server error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-40 text-gray-500">
        Loading student data...
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto bg-white shadow-lg rounded-2xl p-8">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">
        Edit Student
      </h2>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-100 text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 rounded-lg bg-green-100 text-green-700">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-5">
        {/* Username */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">
            Username
          </label>
          <input
            name="userName"
            value={form.userName}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        {/* Email */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">
            Email
          </label>
          <input
            name="email"
            value={form.email}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        {/* First Name */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">
            First Name
          </label>
          <input
            name="firstName"
            value={form.firstName}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        {/* Last Name */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">
            Last Name
          </label>
          <input
            name="lastName"
            value={form.lastName}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        {/* Program */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">
            Program
          </label>
          <select
            name="programId"
            value={form.programId}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            {programs.map(program => (
              <option key={program.programId} value={program.programId}>
                {program.programName}
              </option>
            ))}
          </select>
        </div>

        {/* Semester */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">
            Semester
          </label>
          <select
            name="semesterId"
            value={form.semesterId}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            {semesters.map(semester => (
              <option key={semester.semesterId} value={semester.semesterId}>
                Semester {semester.semesterNumber}
              </option>
            ))}
          </select>
        </div>

        {/* Class */}
        <div>
          <label className="block text-sm text-gray-600 mb-1">
            Class
          </label>
          <select
            name="classId"
            value={form.classId}
            onChange={handleChange}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            {classes.map(classItem => (
              <option key={classItem.classId} value={classItem.classId}>
                {classItem.className}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm text-gray-600 mb-1">
            Status
          </label>

          <select
            name="status"
            value={form.status}
            onChange={e =>
              setForm({ ...form, status: Number(e.target.value) })
            }
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value={1}>Active</option>
            <option value={0}>Inactive</option>
          </select>
        </div>

        {/* Button */}
        <div className="col-span-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="bg-indigo-600 hover:bg-indigo-700 transition text-white px-6 py-2 rounded-lg shadow-md disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Update Student'}
          </button>
        </div>
      </form>
    </div>
  )
}
