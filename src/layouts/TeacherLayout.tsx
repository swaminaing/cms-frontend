import { NavLink, Outlet, useNavigate } from 'react-router'
import { useEffect, useState } from 'react'
import TopBar from '../components/TopBar'
import { useAuth } from '../auth/useAuth'

import {
  ClassesIcon,
  TimetableIcon,
  SubjectsIcon,
  SparkIcon,
} from '../components/admin/AdminUI'

function AttendanceIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
      <path d="M9 11l2 2 4-4" />
      <rect x="3" y="4" width="18" height="18" rx="2" />
    </svg>
  )
}

function LogoutIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  )
}

export default function TeacherLayout() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  /* Lock body scroll */
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  /* ESC to close */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const handleLogout = async () => {
    setOpen(false)
    await logout()
    navigate('/login')
  }

  const navItem = (isActive: boolean) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200
     ${
       isActive
         ? 'bg-violet-100 text-violet-700 shadow-sm'
         : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
     }`

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Bar */}
      <TopBar />

      {/* Mobile menu button */}
      <div className="md:hidden px-4 py-2">
        <button
          onClick={() => setOpen(true)}
          className="px-3 py-2 rounded-lg bg-violet-600 text-white shadow"
          aria-label="Open menu"
        >
          ☰ Menu
        </button>
      </div>

      <div className="flex flex-1 relative">
        {/* Overlay */}
        {open && (
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/40 z-40 md:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          role="navigation"
          className={`
            fixed md:static top-0 left-0 z-50
            h-full w-64 bg-gradient-to-b from-violet-50 via-white to-purple-50
            border-r border-slate-200
            transform transition-transform duration-300
            ${open ? 'translate-x-0' : '-translate-x-full'}
            md:translate-x-0
          `}
        >
          {/* Glow */}
          <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_top,rgba(139,92,246,0.25),transparent_60%)] pointer-events-none" />

          {/* Header */}
          <div className="px-6 py-5 border-b border-slate-200 flex justify-between items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                Teacher
              </p>
              <h2 className="text-xl font-bold text-slate-900">
                Panel
              </h2>
            </div>

            <button
              onClick={() => setOpen(false)}
              className="md:hidden text-slate-600"
              aria-label="Close menu"
            >
              ✕
            </button>
          </div>

          {/* Nav */}
          <nav className="flex flex-col gap-1 p-3 mt-2">
            <NavLink to="/teacher" end onClick={() => setOpen(false)}
              className={({ isActive }) => navItem(isActive)}>
              <ClassesIcon className="h-4 w-4" />
              My Classes
            </NavLink>

            <NavLink to="/teacher/attendance" onClick={() => setOpen(false)}
              className={({ isActive }) => navItem(isActive)}>
              <AttendanceIcon className="h-4 w-4" />
              Attendance
            </NavLink>

            <NavLink to="/teacher/timetable" onClick={() => setOpen(false)}
              className={({ isActive }) => navItem(isActive)}>
              <TimetableIcon className="h-4 w-4" />
              Timetable
            </NavLink>

            <NavLink to="/teacher/subjects" onClick={() => setOpen(false)}
              className={({ isActive }) => navItem(isActive)}>
              <SubjectsIcon className="h-4 w-4" />
              My Subjects
            </NavLink>

            <NavLink to="/teacher/assignments/create" onClick={() => setOpen(false)}
              className={({ isActive }) => navItem(isActive)}>
              <SparkIcon className="h-4 w-4" />
              Create Assignment
            </NavLink>

            <div className="my-4 border-t border-slate-200" />

            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 hover:text-red-600"
            >
              <LogoutIcon className="h-4 w-4" />
              Logout
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}