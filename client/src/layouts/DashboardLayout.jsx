import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, PlusCircle } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import NotificationDropdown from '../components/NotificationDropdown';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/formatters';

export default function DashboardLayout({ title, subtitle, actions = null, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, isAdmin } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-navy-900 truncate">
                {title || 'CampusConnect'}
              </h1>
              {subtitle && (
                <p className="hidden sm:block text-xs text-slate-500 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {!isAdmin && (
              <Link
                to="/complaints/new"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Report Issue
              </Link>
            )}

            <NotificationDropdown />

            <Link
              to="/profile"
              className="flex items-center gap-2 pl-2 pr-3 py-1 rounded-xl hover:bg-slate-100 transition-colors"
              title="Profile & settings"
            >
              <div className="w-8 h-8 rounded-lg bg-navy-900 text-white text-xs font-bold flex items-center justify-center">
                {getInitials(user?.name)}
              </div>
              <span className="hidden md:block text-xs font-semibold text-navy-900 max-w-[120px] truncate">
                {user?.name}
              </span>
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto space-y-6">
          {actions && <div className="flex flex-wrap items-center justify-between gap-3">{actions}</div>}
          {children}
        </main>
      </div>
    </div>
  );
}
