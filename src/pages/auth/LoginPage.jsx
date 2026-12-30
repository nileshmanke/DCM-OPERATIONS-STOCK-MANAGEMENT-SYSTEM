import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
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
    <div className="flex min-h-screen flex-col bg-[#f4f6f9] lg:flex-row">
      {/* Left Enterprise Hero Panel */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 px-8 py-10 text-white lg:w-[50%] lg:px-14 lg:py-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-blue-500/15 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-base font-extrabold text-white shadow-lg shadow-emerald-950/60">
            S4S
          </div>
          <div>
            <p className="text-base font-bold tracking-tight">DCM Operations &amp; Stock ERP</p>
            <p className="text-xs text-emerald-300/90">Collection Centre Inventory &amp; Dispatch System</p>
          </div>
        </div>

        <div className="relative z-10 my-10 max-w-lg lg:my-0">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            MongoDB Atlas Cloud Sync · Vercel Serverless API
          </div>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            Streamline daily raw material, processing &amp; SFG dispatch operations.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Built for decentralized collection centres with automated next-day opening stock
            carry-forward, strictly isolated RM &amp; SFG ledgers, irreversible submission
            locking, and executive analytics.
          </p>

          <div className="mt-8 grid gap-3.5 sm:grid-cols-2">
            {[
              {
                icon: Building2,
                title: `${dcms.length} Unique Dummy DCMs`,
                desc: dateBounds.minDate
                  ? `${dateBounds.dates.length} day(s) of entries recorded`
                  : 'Fresh clean slate ready for day-wise entry',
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
                className="rounded-2xl border border-white/10 bg-white/[0.05] p-3.5 backdrop-blur-sm"
              >
                <Icon className="h-4 w-4 text-emerald-400" />
                <p className="mt-2 text-xs font-bold text-white">{title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-300/90">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-[11px] text-slate-400">
          Cloud-backed operations system powered by MongoDB Atlas &amp; HttpOnly JWT sessions. Demo credentials are not intended for production security.
        </p>
      </div>

      {/* Right Sign-In Panel */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10 lg:p-12">
        <div className="w-full max-w-md">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-elevated sm:p-9">
            <div className="mb-6">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">Sign in to your portal</h2>
              <p className="mt-1 text-xs text-slate-500">
                Select your role below and enter your credentials to continue.
              </p>
            </div>

            {/* Dual Role Switcher */}
            <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
              <button
                type="button"
                onClick={() => handleTabSwitch('fe')}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
                  roleTab === 'fe'
                    ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200/80'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <UserCheck className="h-4 w-4" />
                FE Login
              </button>
              <button
                type="button"
                onClick={() => handleTabSwitch('admin')}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
                  roleTab === 'admin'
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Login
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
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
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={roleTab === 'admin' ? 'e.g. admin' : 'e.g. fe1'}
                  className="erp-input py-2.5"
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
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="erp-input py-2.5 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white shadow-sm transition-all active:scale-[0.99] ${
                  roleTab === 'admin'
                    ? 'bg-navy-900 hover:bg-navy-800'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                <span>
                  {roleTab === 'admin' ? 'Sign in as Administrator' : 'Sign in as Field Executive'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Demo Quick-Fill Credentials */}
            <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
              <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Demo Credentials (click to autofill)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('fe')}
                  className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-left transition-all hover:border-emerald-400 hover:bg-emerald-50/60"
                >
                  <p className="text-[11px] font-bold text-emerald-700">FE Account</p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-600">fe1 / FE@123</p>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin')}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-left transition-all hover:border-navy-700 hover:bg-slate-100"
                >
                  <p className="text-[11px] font-bold text-navy-900">Admin Account</p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-600">admin / Admin@123</p>
                </button>
              </div>
              <p className="mt-2 text-[10px] text-slate-400">
                fe1 has all {dcms.length} fresh dummy DCMs assigned. Extra demo accounts: fe2, fe3 (password: FE@123)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
