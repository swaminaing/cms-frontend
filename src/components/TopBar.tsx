import { Link } from 'react-router'
import { useAuth } from '../auth/useAuth'

function CrownIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
      <path d="M2 7l5 4 5-6 5 6 5-4v10H2V7z" />
      <path d="M2 17h20" />
    </svg>
  )
}

export default function TopBar() {
  const { user } = useAuth()

  const roleLabel =
    user?.roleId === 1
      ? 'Admin'
      : user?.roleId === 2
      ? 'Teacher'
      : user?.roleId === 3
      ? 'Student'
      : 'User'

  const profileLink =
    user?.roleId === 1
      ? '/admin/profile'
      : user?.roleId === 2
      ? '/teacher/profile'
      : '/student/profile'

  const roleColor =
    user?.roleId === 1
      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
      : user?.roleId === 2
      ? 'bg-sky-50 text-sky-700 border-sky-200'
      : 'bg-emerald-50 text-emerald-700 border-emerald-200'

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="flex items-center justify-between px-4 py-3 md:px-6">

        {/* LEFT: Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
            <CrownIcon className="h-5 w-5" />
          </div>

          {/* Brand text */}
          <div className="hidden sm:block leading-tight truncate">
            <p className="text-sm font-semibold text-slate-900 truncate">
              Conqueror International College
            </p>
            <p className="text-xs text-slate-500 truncate">
              College Management System
            </p>
          </div>
        </div>

        {/* RIGHT: Actions */}
        <div className="flex items-center gap-2 sm:gap-3">

          {/* Role badge (tablet+) */}
          <span
            className={`hidden md:inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${roleColor}`}
          >
            {roleLabel}
          </span>

          {/* Profile */}
          <Link
            to={profileLink}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 transition"
          >
            {/* Username hidden on mobile */}
            <span className="hidden sm:inline truncate max-w-[120px]">
              {user?.userName ?? 'Profile'}
            </span>

            {/* Mobile avatar fallback */}
            <span className="sm:hidden text-xs font-semibold">
              Me
            </span>
          </Link>
        </div>
      </div>
    </header>
  )
}
