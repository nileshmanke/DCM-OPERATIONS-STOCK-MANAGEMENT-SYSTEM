import React, { useState } from 'react';
import { CalendarDays, Menu, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { formatDate, getTodayISO } from '../../utils/formatters';
import { Sidebar } from './Sidebar';

export function DashboardLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currentUser, isAdmin } = useAuth();
  const { dcms, settings } = useAppData();
  const today = getTodayISO();

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f6f9]">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Utility Header */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-4 shadow-sm sm:px-6 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {settings?.organization || 'Demo DCM Network'}
              </p>
              <p className="text-sm font-bold text-slate-900">
                {settings?.appName || 'DCM Operations & Stock Management'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 md:flex">
              <CalendarDays className="h-3.5 w-3.5 text-emerald-600" />
              <span>Today: {formatDate(today)}</span>
            </div>
            <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 xl:flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Local Storage v{settings?.schemaVersion || '1.0.0'} · {dcms.length} DCMs</span>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800">
              <span
                className={`h-2 w-2 rounded-full ${isAdmin ? 'bg-navy-800' : 'bg-emerald-500'}`}
              />
              <span className="max-w-[140px] truncate">{currentUser?.fullName}</span>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 scrollbar-thin print-full">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
