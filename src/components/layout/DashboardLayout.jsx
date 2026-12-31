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
    <div className="relative flex h-screen overflow-hidden">
      {/* Subtle fixed iPhone aurora ambient orbs */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden no-print">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-sky-300/35 blur-[90px]" />
        <div className="absolute right-[10%] -top-20 h-96 w-96 rounded-full bg-emerald-300/30 blur-[95px]" />
        <div className="absolute bottom-[-120px] right-[-80px] h-[440px] w-[440px] rounded-full bg-indigo-300/30 blur-[100px]" />
        <div className="absolute bottom-[10%] left-[20%] h-80 w-80 rounded-full bg-purple-200/30 blur-[90px]" />
      </div>

      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Floating Frosted Glass Header Capsule */}
        <header className="glass-header mx-3 mt-3 flex h-16 shrink-0 items-center justify-between rounded-[22px] px-4 sm:mx-5 sm:px-5 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="glass-pill rounded-full p-2 text-slate-700 transition-transform active:scale-95 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500/80">
                {settings?.organization || 'Demo DCM Network'}
              </p>
              <p className="text-[14px] font-bold tracking-tight text-slate-900">
                {settings?.appName || 'DCM Operations & Stock Management'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="glass-pill hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 md:flex">
              <CalendarDays className="h-3.5 w-3.5 text-emerald-600" />
              <span>{formatDate(today)}</span>
            </div>
            <div className="hidden items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-800 backdrop-blur-md xl:flex">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>MongoDB Atlas · {dcms.length} DCMs</span>
            </div>
            <div className="glass-pill flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold text-slate-800">
              <span
                className={`h-2 w-2 rounded-full shadow-sm ${isAdmin ? 'bg-indigo-600' : 'bg-emerald-500'}`}
              />
              <span className="max-w-[160px] truncate">{currentUser?.fullName}</span>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto px-3 py-5 sm:px-5 lg:px-6 scrollbar-thin print-full">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
