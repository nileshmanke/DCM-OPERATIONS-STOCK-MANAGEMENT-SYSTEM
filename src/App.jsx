import React from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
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
