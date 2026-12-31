import React from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Database, RefreshCw } from 'lucide-react';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './pages/auth/LoginPage';
import { AdminDailyReports } from './pages/admin/AdminDailyReports';
import { AdminOverview } from './pages/admin/AdminOverview';
import { AdminSettings } from './pages/admin/AdminSettings';
import { DayWiseAnalysis } from './pages/admin/analytics/DayWiseAnalysis';
import { DcmWiseAnalysis } from './pages/admin/analytics/DcmWiseAnalysis';
import { FeWiseAnalysis } from './pages/admin/analytics/FeWiseAnalysis';
import { CommodityManagement } from './pages/admin/CommodityManagement';
import { DcmManagement } from './pages/admin/DcmManagement';
import { ExportBackup } from './pages/admin/ExportBackup';
import { FcManagement } from './pages/admin/FcManagement';
import { FeManagement } from './pages/admin/FeManagement';
import { StockManagement } from './pages/admin/StockManagement';
import { FeDailyEntry } from './pages/fe/FeDailyEntry';
import { FeDashboard } from './pages/fe/FeDashboard';
import { FeDcms } from './pages/fe/FeDcms';
import { FeProfile } from './pages/fe/FeProfile';
import { FeReports } from './pages/fe/FeReports';
import { FeSubmissions } from './pages/fe/FeSubmissions';

function DatabaseSetupScreen({ dbStatus, onRetry }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="glass-modal w-full max-w-xl rounded-[32px] p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-[0_8px_20px_-6px_rgba(245,158,11,0.55),inset_0_1px_0_rgba(255,255,255,0.5)]">
          <Database className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Connect MongoDB Atlas to Start
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {dbStatus.message || 'MongoDB Atlas is not connected yet. This app uses MongoDB Atlas only (no Local Storage fallback).'}
        </p>

        <div className="mt-5 space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
          <p className="font-bold text-slate-900">Required Environment Variables:</p>
          <p>
            1. Add <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] ring-1 ring-slate-200">MONGODB_URI</code> to <code className="font-mono">.env</code> (local) and Vercel Project Environment Variables.
          </p>
          <p>
            2. Add <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] ring-1 ring-slate-200">JWT_SECRET</code> (random 32+ character secret).
          </p>
          <p>
            3. Optional: <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] ring-1 ring-slate-200">MONGODB_DB_NAME</code> (defaults to <code className="font-mono">dcm_operations</code>).
          </p>
          <p className="pt-1 text-slate-500">
            In MongoDB Atlas → Network Access, ensure your IP (or <code className="font-mono">0.0.0.0/0</code> for Vercel serverless) is allowed.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <p className="text-[11px] text-slate-400">
            First connection auto-seeds 100 unique dummy DCMs, 4 FCs, 3 FEs, and demo accounts.
          </p>
          <button type="button" onClick={onRetry} className="erp-btn-primary">
            <RefreshCw className="h-4 w-4" />
            Retry Connection
          </button>
        </div>
      </div>
    </div>
  );
}

function ProtectedRoleRoute({ allowedRole }) {
  const { isAuthenticated, currentUser } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (currentUser.role !== allowedRole) {
    return (
      <Navigate
        to={currentUser.role === 'admin' ? '/admin/overview' : '/fe/dashboard'}
        replace
      />
    );
  }
  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
}

function RootRedirect() {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={isAdmin ? '/admin/overview' : '/fe/dashboard'} replace />;
}

export default function App() {
  const { authLoading, dbStatus, recheckConnection } = useAuth();

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center text-slate-700">
        <div className="erp-card flex flex-col items-center px-10 py-8">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-500/25 border-t-emerald-500" />
          <p className="mt-3 text-sm font-semibold">Connecting to MongoDB Atlas...</p>
        </div>
      </div>
    );
  }

  if (dbStatus.checked && !dbStatus.dbConnected) {
    return <DatabaseSetupScreen dbStatus={dbStatus} onRetry={recheckConnection} />;
  }

  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Protected FE Portal */}
      <Route path="/fe" element={<ProtectedRoleRoute allowedRole="fe" />}>
        <Route index element={<Navigate to="/fe/dashboard" replace />} />
        <Route path="dashboard" element={<FeDashboard />} />
        <Route path="daily-entry" element={<FeDailyEntry />} />
        <Route path="submissions" element={<FeSubmissions />} />
        <Route path="dcms" element={<FeDcms />} />
        <Route path="reports" element={<FeReports />} />
        <Route path="profile" element={<FeProfile />} />
      </Route>

      {/* Protected Admin Portal */}
      <Route path="/admin" element={<ProtectedRoleRoute allowedRole="admin" />}>
        <Route index element={<Navigate to="/admin/overview" replace />} />
        <Route path="overview" element={<AdminOverview />} />
        <Route path="dcms" element={<DcmManagement />} />
        <Route path="fes" element={<FeManagement />} />
        <Route path="fcs" element={<FcManagement />} />
        <Route path="commodities" element={<CommodityManagement />} />
        <Route path="daily-reports" element={<AdminDailyReports />} />
        <Route path="analytics/day-wise" element={<DayWiseAnalysis />} />
        <Route path="analytics/dcm-wise" element={<DcmWiseAnalysis />} />
        <Route path="analytics/fe-wise" element={<FeWiseAnalysis />} />
        <Route path="stock" element={<StockManagement />} />
        <Route path="export" element={<ExportBackup />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
