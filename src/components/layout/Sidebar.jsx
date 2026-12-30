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
  const { currentUser, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const groups = isAdmin ? ADMIN_NAV : FE_NAV;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-[1px] lg:hidden no-print"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-navy-900 text-slate-200 transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/50">
              S4S
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold tracking-tight text-white">DCM Ops ERP</p>
              <p className="text-[11px] font-medium text-emerald-400/90">
                {isAdmin ? 'Admin Control Center' : 'Field Executive Portal'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
          {groups.map((grp) => (
            <div key={grp.group} className="mb-5">
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400/80">
                {grp.group}
              </p>
              <div className="space-y-0.5">
                {grp.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950/40'
                          : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0 opacity-90" />
                    <span className="truncate">{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* User footer + Logout */}
        <div className="border-t border-white/10 p-3">
          <div className="mb-2 flex items-center gap-3 rounded-xl bg-white/[0.05] px-3 py-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/30">
              {getInitials(currentUser?.fullName || currentUser?.username)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">
                {currentUser?.fullName || currentUser?.username}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                @{currentUser?.username} · {isAdmin ? 'Admin' : 'FE'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
