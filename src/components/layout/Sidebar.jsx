import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Building2,
  ClipboardCheck,
  DatabaseBackup,
  FileBarChart2,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  Settings,
  TrendingUp,
  UserCircle2,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/formatters';

const ADMIN_NAV = [
  {
    group: 'Operations',
    items: [
      { to: '/admin/overview', label: 'Overview', icon: LayoutDashboard },
      { to: '/admin/daily-reports', label: 'Daily Reports', icon: FileSpreadsheet },
      { to: '/admin/stock', label: 'Stock Management', icon: Warehouse },
    ],
  },
  {
    group: 'Master Data',
    items: [
      { to: '/admin/dcms', label: 'DCM Management', icon: Building2 },
      { to: '/admin/fes', label: 'FE Management', icon: Users },
      { to: '/admin/fcs', label: 'FC Management', icon: UserCircle2 },
      { to: '/admin/commodities', label: 'Commodity Management', icon: Package },
    ],
  },
  {
    group: 'Analytics',
    items: [
      { to: '/admin/analytics/day-wise', label: 'Day-Wise Analysis', icon: BarChart3 },
      { to: '/admin/analytics/dcm-wise', label: 'DCM-Wise Analysis', icon: Activity },
      { to: '/admin/analytics/fe-wise', label: 'FE-Wise Analysis', icon: TrendingUp },
    ],
  },
  {
    group: 'System',
    items: [
      { to: '/admin/export', label: 'Export & Backup', icon: DatabaseBackup },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const FE_NAV = [
  {
    group: 'Field Operations',
    items: [
      { to: '/fe/dashboard', label: 'My Dashboard', icon: LayoutDashboard },
      { to: '/fe/daily-entry', label: 'Daily Entry', icon: ClipboardCheck },
      { to: '/fe/submissions', label: 'My Submissions', icon: FileSpreadsheet },
      { to: '/fe/dcms', label: 'My DCMs', icon: Building2 },
      { to: '/fe/reports', label: 'My Reports', icon: FileBarChart2 },
    ],
  },
  {
    group: 'Account',
    items: [{ to: '/fe/profile', label: 'Profile', icon: UserCircle2 }],
  },
];

export function Sidebar({ mobileOpen, onCloseMobile }) {
  const { currentUser, isAdmin, logout, loggingOut } = useAuth();
  const navigate = useNavigate();
  const groups = isAdmin ? ADMIN_NAV : FE_NAV;

  const handleLogout = async () => {
    if (loggingOut) return;
    await logout();
    navigate('/login');
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-md lg:hidden no-print"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`glass-sidebar fixed inset-y-3 left-3 z-50 flex w-[258px] flex-col rounded-[28px] text-slate-800 transition-transform duration-300 ease-out lg:static lg:my-3 lg:ml-3 lg:translate-x-0 no-print ${
          mobileOpen ? 'translate-x-0' : '-translate-x-[112%]'
        }`}
      >
        {/* Brand */}
        <div className="flex h-[70px] items-center justify-between border-b border-white/60 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600 text-sm font-extrabold text-white shadow-[0_8px_18px_-4px_rgba(16,185,129,0.55),inset_0_1px_0_rgba(255,255,255,0.5)]">
              S4S
            </div>
            <div className="leading-tight">
              <p className="text-[14px] font-bold tracking-tight text-slate-900">DCM Ops</p>
              <p className="text-[11px] font-semibold text-emerald-700/90">
                {isAdmin ? 'Admin Control' : 'Field Executive'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-full bg-white/50 p-1.5 text-slate-500 transition-colors hover:bg-white/90 hover:text-slate-900 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
          {groups.map((grp) => (
            <div key={grp.group} className="mb-5">
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500/80">
                {grp.group}
              </p>
              <div className="space-y-1">
                {grp.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
                        isActive
                          ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[0_8px_20px_-6px_rgba(5,150,105,0.52),inset_0_1px_0_rgba(255,255,255,0.45)]'
                          : 'text-slate-700 hover:bg-white/65 hover:text-slate-950 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]'
                      }`
                    }
                  >
                    <Icon className="h-[17px] w-[17px] shrink-0" />
                    <span className="truncate">{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* User footer + Logout */}
        <div className="border-t border-white/60 p-3">
          <div className="mb-2 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/55 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-800 to-slate-950 text-xs font-bold text-white shadow-sm ring-2 ring-white/80">
              {getInitials(currentUser?.fullName || currentUser?.username)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">
                {currentUser?.fullName || currentUser?.username}
              </p>
              <p className="truncate text-[11px] font-medium text-slate-500">
                @{currentUser?.username} · {isAdmin ? 'Admin' : 'FE'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-white/80 bg-white/50 px-3 py-2 text-xs font-semibold text-slate-700 transition-all hover:border-rose-200 hover:bg-rose-500/15 hover:text-rose-700 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Logging out...
              </>
            ) : (
              <>
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
