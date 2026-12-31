import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';

export function LoginPage() {
  const { isAuthenticated, isAdmin, login } = useAuth();
  const { dcms, dateBounds } = useAppData();
  const navigate = useNavigate();

  const [roleTab, setRoleTab] = useState('fe'); // 'fe' | 'admin'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin/overview' : '/fe/dashboard'} replace />;
  }

  const handleTabSwitch = (nextRole) => {
    setRoleTab(nextRole);
    setError('');
  };

  const fillDemo = (role) => {
    setRoleTab(role);
    setError('');
    if (role === 'admin') {
      setUsername('admin');
      setPassword('Admin@123');
    } else {
      setUsername('fe1');
      setPassword('FE@123');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }
    setSubmitting(true);
    const res = await login(username.trim(), password, roleTab);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    toast.success(`Welcome back, ${res.user.fullName}!`);
    navigate(res.user.role === 'admin' ? '/admin/overview' : '/fe/dashboard', { replace: true });
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-4 sm:p-8">
      {/* Vivid soft iPhone aurora wallpaper orbs behind glass panels */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[460px] w-[460px] rounded-full bg-sky-400/40 blur-[110px]" />
        <div className="absolute right-[-80px] top-[-60px] h-[440px] w-[440px] rounded-full bg-emerald-400/35 blur-[110px]" />
        <div className="absolute bottom-[-120px] left-[25%] h-[500px] w-[500px] rounded-full bg-indigo-400/35 blur-[120px]" />
        <div className="absolute bottom-[10%] right-[12%] h-[360px] w-[360px] rounded-full bg-fuchsia-300/30 blur-[100px]" />
      </div>

      <div className="grid w-full max-w-[1160px] grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left Translucent Obsidian-Glass Feature Card */}
        <div className="glass-hero-dark relative flex flex-col justify-between overflow-hidden rounded-[34px] p-8 text-white sm:p-10 lg:col-span-6">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-400/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />

          <div className="relative z-10 flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-[18px] bg-gradient-to-br from-emerald-300 via-emerald-500 to-teal-600 text-base font-extrabold text-white shadow-[0_10px_24px_-6px_rgba(16,185,129,0.6),inset_0_1px_0_rgba(255,255,255,0.6)]">
              S4S
            </div>
            <div>
              <p className="text-base font-bold tracking-tight">DCM Operations &amp; Stock</p>
              <p className="text-xs font-medium text-emerald-200/90">
                Collection Centre Inventory &amp; Dispatch
              </p>
            </div>
          </div>

          <div className="relative z-10 my-10">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
              MongoDB Atlas Cloud Sync · Vercel Serverless API
            </div>
            <h1 className="text-3xl font-bold leading-[1.15] tracking-tight sm:text-4xl">
              Streamline daily raw material, processing &amp; SFG dispatch.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-200/85">
              Built for decentralized collection centres with automated next-day opening stock
              carry-forward, strictly isolated RM &amp; SFG ledgers, irreversible submission
              locking, and executive analytics.
            </p>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {[
                {
                  icon: Building2,
                  title: dcms.length > 0 ? `${dcms.length} Active DCMs` : 'Multi-Centre DCM Network',
                  desc: dateBounds.minDate
                    ? `${dateBounds.dates.length} day(s) of entries recorded`
                    : 'Cloud-synced centres ready for day-wise entry',
                },
                {
                  icon: Lock,
                  title: 'Locked Daily Reports',
                  desc: 'FE reports lock on submit; Admin unlocks with audit reason',
                },
                {
                  icon: TrendingUp,
                  title: 'Dynamic Stock Ledger',
                  desc: 'Auto carry-forward across DCM, RM & SFG commodities',
                },
                {
                  icon: ShieldCheck,
                  title: 'Role-Based Portals',
                  desc: 'Dedicated fast-entry FE desk & Admin BI command centre',
                },
              ].map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-white/15 bg-white/[0.08] p-3.5 backdrop-blur-md transition-colors hover:bg-white/[0.12]"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300 ring-1 ring-white/15">
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="mt-2.5 text-xs font-bold text-white">{title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-200/80">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-[11px] text-slate-300/75">
            Cloud-backed operations system powered by MongoDB Atlas &amp; HttpOnly JWT sessions. Demo credentials are not intended for production security.
          </p>
        </div>

        {/* Right Frosted Pearl-Glass Sign-In Card */}
        <div className="flex items-center justify-center lg:col-span-6">
          <div className="glass-modal w-full max-w-[460px] rounded-[34px] p-7 sm:p-10">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">Sign in</h2>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Choose your role and enter your credentials to continue.
              </p>
            </div>

            {/* iOS Segmented Control Role Switcher */}
            <div className="mb-6 grid grid-cols-2 gap-1 rounded-full border border-white/80 bg-slate-900/[0.06] p-1 backdrop-blur-md">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleTabSwitch('fe')}
                className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold transition-all duration-200 disabled:opacity-60 ${
                  roleTab === 'fe'
                    ? 'bg-white text-emerald-700 shadow-[0_4px_12px_-2px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,1)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="h-4 w-4" />
                FE Login
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleTabSwitch('admin')}
                className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-bold transition-all duration-200 disabled:opacity-60 ${
                  roleTab === 'admin'
                    ? 'bg-gradient-to-b from-slate-800 to-slate-950 text-white shadow-[0_6px_16px_-4px_rgba(15,23,42,0.35)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Login
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-rose-300/60 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-800 backdrop-blur-md">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Username
                </label>
                <input
                  type="text"
                  autoComplete="username"
                  disabled={submitting}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={roleTab === 'admin' ? 'e.g. admin' : 'e.g. fe1'}
                  className="erp-input py-3"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    autoComplete="current-password"
                    disabled={submitting}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="erp-input py-3 pr-11"
                  />
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 transition-colors hover:bg-white/60 hover:text-slate-700 disabled:opacity-50"
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`mt-2 w-full py-3 ${
                  roleTab === 'admin' ? 'erp-btn-navy' : 'erp-btn-primary'
                }`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {roleTab === 'admin' ? 'Sign in as Administrator' : 'Sign in as Field Executive'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Glass Demo Quick-Fill Credentials */}
            <div className="mt-6 rounded-[22px] border border-white/80 bg-white/45 p-4 backdrop-blur-md">
              <p className="mb-2.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Demo Credentials (click to autofill)
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => fillDemo('fe')}
                  className="rounded-2xl border border-emerald-300/60 bg-white/65 px-3 py-2.5 text-left transition-all hover:bg-emerald-50/80 active:scale-[0.97]"
                >
                  <p className="text-[11px] font-bold text-emerald-700">FE Account</p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-600">fe1 / FE@123</p>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin')}
                  className="rounded-2xl border border-white/90 bg-white/65 px-3 py-2.5 text-left transition-all hover:bg-white/95 active:scale-[0.97]"
                >
                  <p className="text-[11px] font-bold text-slate-900">Admin Account</p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-600">admin / Admin@123</p>
                </button>
              </div>
              <p className="mt-2.5 text-[10px] text-slate-500">
                Additional demo FE accounts: fe2, fe3 (password: FE@123)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
