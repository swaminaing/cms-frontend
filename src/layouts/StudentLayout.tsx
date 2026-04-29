import { NavLink, Outlet, useNavigate } from 'react-router'
import { useEffect, useState } from 'react'
import TopBar from '../components/TopBar'
import { useAuth } from '../auth/useAuth'
import {
  DashboardIcon,
  SparkIcon,
  ProgramsIcon,
  ClassesIcon,
  SubjectsIcon,
  AlertIcon,
} from '../components/admin/AdminUI'

export default function StudentLayout() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  /* ✅ Lock body scroll when sidebar is open */
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  /* ✅ Close on ESC key */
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
    `group flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200
    ${
      isActive
        ? 'bg-emerald-100 text-emerald-700 shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Top Bar */}
      <TopBar />

      {/* Mobile Menu Button */}
      <div className="md:hidden px-4 py-2">
        <button
          aria-label="Open menu"
          onClick={() => setOpen(true)}
          className="px-3 py-2 rounded-lg bg-emerald-600 text-white shadow"
        >
          ☰ Menu
        </button>
      </div>

      <div className="flex flex-1 relative">
        {/* Overlay */}
        {open && (
          <div
            aria-hidden
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/40 z-40 md:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          role="navigation"
          className={`
            fixed md:static top-0 left-0 z-50
            h-full w-64 bg-gradient-to-b from-emerald-50 via-white to-teal-50
            border-r border-slate-200
            transform transition-transform duration-300
            ${open ? 'translate-x-0' : '-translate-x-full'}
            md:translate-x-0
          `}
        >
          {/* Glow */}
          <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.25),transparent_60%)] pointer-events-none" />

          {/* Header */}
          <div className="p-5 border-b border-slate-200 flex justify-between items-center relative z-10">
            <div>
              <div className="text-lg font-bold text-emerald-700">
                Student Panel
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Manage your learning activities
              </p>
            </div>

            {/* Close button */}
            <button
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="md:hidden text-slate-600"
            >
              ✕
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex flex-col gap-1 p-3 mt-2 relative z-10">
            <NavLink
              to="/student"
              end
              onClick={() => setOpen(false)}
              className={({ isActive }) => navItem(isActive)}
            >
              <DashboardIcon className="w-5 h-5" />
              Attendance
            </NavLink>

            <NavLink
              to="/student/check-in"
              onClick={() => setOpen(false)}
              className={({ isActive }) => navItem(isActive)}
            >
              <SparkIcon className="w-5 h-5" />
              Check In
            </NavLink>

            <NavLink
              to="/student/program"
              onClick={() => setOpen(false)}
              className={({ isActive }) => navItem(isActive)}
            >
              <ProgramsIcon className="w-5 h-5" />
              Program
            </NavLink>

            <NavLink
              to="/student/classes"
              onClick={() => setOpen(false)}
              className={({ isActive }) => navItem(isActive)}
            >
              <ClassesIcon className="w-5 h-5" />
              Classes
            </NavLink>

            <NavLink
              to="/student/subjects"
              onClick={() => setOpen(false)}
              className={({ isActive }) => navItem(isActive)}
            >
              <SubjectsIcon className="w-5 h-5" />
              Subjects
            </NavLink>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="mt-6 flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition"
            >
              <AlertIcon className="w-5 h-5" />
              Logout
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}