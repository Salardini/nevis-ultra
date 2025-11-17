import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Users,
  Settings,
  Workflow,
  LogOut,
  ShieldCheck,
  Moon,
  Sun
} from 'lucide-react';
import { useAuth } from '../store/AuthContext.jsx';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'clinician', 'viewer'] },
  { to: '/generate', label: 'Generate Note', icon: FileText, roles: ['admin', 'clinician'] },
  { to: '/services', label: 'Services', icon: Workflow, roles: ['admin'] },
  { to: '/patients', label: 'Patients', icon: Users, roles: ['admin', 'clinician'] },
  { to: '/settings', label: 'Settings', icon: Settings, roles: ['admin'] }
];

export default function Sidebar({ darkMode, onToggleDarkMode }) {
  const { logout, userRole } = useAuth();

  return (
    <aside className="flex w-72 flex-col border-r border-slate-200 bg-white/80 p-6 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <p className="text-lg font-semibold">Nevis Medical</p>
          <p className="text-xs text-slate-500">HIPAA Compliant</p>
        </div>
        <ShieldCheck className="text-emerald-500" />
      </div>

      <nav className="flex flex-1 flex-col space-y-2">
        {navItems
          .filter((item) => item.roles.includes(userRole))
          .map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition hover:bg-brand/10 hover:text-brand dark:hover:bg-brand/20 ${
                    isActive ? 'bg-brand/10 text-brand dark:bg-brand/20' : 'text-slate-600 dark:text-slate-300'
                  }`
                }
              >
                <Icon size={18} />
                {item.label}
              </NavLink>
            );
          })}
      </nav>

      <div className="space-y-4">
        <button
          type="button"
          onClick={onToggleDarkMode}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700"
        >
          <span>Dark Mode</span>
          {darkMode ? <Moon size={16} /> : <Sun size={16} />}
        </button>
        <button
          type="button"
          onClick={logout}
          className="btn-secondary flex items-center justify-center gap-2"
        >
          <LogOut size={16} /> Logout
        </button>
        <p className="text-xs text-slate-500">Version 1.0 • Role: {userRole}</p>
      </div>
    </aside>
  );
}
