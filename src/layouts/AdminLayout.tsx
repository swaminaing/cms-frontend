import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/useAuth'
import TopBar from '../components/TopBar'
import {
  ClassesIcon,
  DashboardIcon,
  MobileMenuIcon,
  ProgramsIcon,
  StudentsIcon,
  SubjectsIcon,
  TeachersIcon,
} from '../components/admin/AdminUI'

export default function AdminLayout() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? 'text-slate-900 border-l-2 border-slate-900 bg-slate-100'
      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'

  const links = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: DashboardIcon },
    { to: '/admin/students', label: 'Students', icon: StudentsIcon },
    { to: '/admin/teachers', label: 'Teachers', icon: TeachersIcon },
    { to: '/admin/programs', label: 'Programs', icon: ProgramsIcon },
    { to: '/admin/classes', label: 'Classes', icon: ClassesIcon },
    { to: '/admin/subjects', label: 'Subjects', icon: SubjectsIcon },
  ]

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar />

      <div className="mx-auto flex min-h-[calc(100vh-57px)] w-full max-w-[1400px] gap-6 px-4 py-5">

        {/* Mobile Button */}
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="fixed bottom-5 right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm lg:hidden"
        >
          <MobileMenuIcon className="h-5 w-5" />
        </button>

        {/* Overlay */}
        {sidebarOpen && (
          <button
            type="button"
            className="fixed inset-0 z-30 bg-black/20 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        {/* Sidebar */}
        <aside
          className={`fixed top-0 left-0 z-40 h-screen w-[260px] max-w-[85vw]
          bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950
          text-slate-100 border-r border-white/10 p-5 rounded-2xl
          transition-transform duration-300
          lg:sticky lg:top-5 lg:h-[calc(100vh-40px)] lg:translate-x-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <div className="flex h-full flex-col justify-between">

            {/* Header / Brand */}
            <div>
              <div className="flex items-center gap-2 mb-6">
                <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow-lg">
                  C
                </div>
                <div>
                  <h1 className="text-lg font-semibold tracking-wide">
                    Conqueror
                  </h1>
                  <p className="text-xs text-slate-300">Admin Panel</p>
                </div>
              </div>

              {/* Nav */}
              <nav className="flex flex-col gap-1">
                {links.map(item => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition
                        ${
                          isActive
                            ? 'bg-indigo-600 text-white shadow-md'
                            : 'text-slate-200 hover:bg-white/10 hover:text-white'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                })}
              </nav>
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-white/10 space-y-3">

              <div className="text-xs text-slate-400">
                {location.pathname
                  .split('/')
                  .filter(Boolean)
                  .slice(-1)[0]
                  ?.replace('-', ' ') || 'dashboard'}
              </div>

              <button
                onClick={handleLogout}
                className="w-full text-left text-sm text-rose-400 hover:text-rose-300 transition"
              >
                Logout
              </button>
            </div>
          </div>
        </aside>
        {/* Main */}
        <main className="flex-1 min-w-0">
          <div className="bg-white border border-slate-200 rounded-xl p-5 min-h-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}