import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { apiRequest, fetchBootstrapApi } from '../services/apiService';
import { enrichLedgerRows, getAvailableDateBounds } from '../services/reportService';
import { recalculateStockLedger } from '../services/stockCalculationService';
import { useAuth } from './AuthContext';

const AppDataContext = createContext(null);

const DEFAULT_SETTINGS = {
  schemaVersion: '3.0.0-mongo',
  appName: 'S4S DCM Operations & Stock Management',
  organization: 'Demo DCM Network',
  weightUnit: 'kg',
  allowNegativeStock: false,
  autoSaveEnabled: true,
  autoSaveDelayMs: 600,
  seedMeta: {},
};

export function AppDataProvider({ children }) {
  const { currentUser, syncCurrentUser, logout } = useAuth();

  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [fcs, setFcs] = useState([]);
  const [fes, setFes] = useState([]);
  const [dcms, setDcms] = useState([]);
  const [rmCommodities, setRmCommodities] = useState([]);
  const [sfgCommodities, setSfgCommodities] = useState([]);
  const [dailyDrafts, setDailyDrafts] = useState([]);
  const [dailySubmissions, setDailySubmissions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const clearData = useCallback(() => {
    setUsers([]);
    setFcs([]);
    setFes([]);
    setDcms([]);
    setRmCommodities([]);
    setSfgCommodities([]);
    setDailyDrafts([]);
    setDailySubmissions([]);
    setAuditLogs([]);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const refreshData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    const res = await fetchBootstrapApi();
    if (!res.ok) {
      if (!silent) toast.error(res.error || 'Failed to load data from MongoDB Atlas.');
      if (!silent) setLoading(false);
      return res;
    }
    setUsers(res.users || []);
    setFcs(res.fcs || []);
    setFes(res.fes || []);
    setDcms(res.dcms || []);
    setRmCommodities(res.rmCommodities || []);
    setSfgCommodities(res.sfgCommodities || []);
    setDailyDrafts(res.dailyDrafts || []);
    setDailySubmissions(res.dailySubmissions || []);
    setAuditLogs(res.auditLogs || []);
    setSettings({ ...DEFAULT_SETTINGS, ...(res.settings || {}) });
    if (!silent) setLoading(false);
    return res;
  }, []);

  useEffect(() => {
    if (currentUser?.id) {
      refreshData();
    } else {
      clearData();
    }
  }, [currentUser?.id, refreshData, clearData]);

  // Derived deterministic ledger index for instant UI preview (matches backend stockEngine 1:1!)
  const ledgerState = useMemo(
    () =>
      recalculateStockLedger({
        dcms,
        submissions: dailySubmissions,
        drafts: dailyDrafts,
        includeDrafts: true,
      }),
    [dcms, dailySubmissions, dailyDrafts]
  );

  const enrichedLedgerRows = useMemo(
    () =>
      enrichLedgerRows({
        ledgerRows: ledgerState.ledgerRows,
        dcms,
        fcs,
        fes,
        rmCommodities,
        sfgCommodities,
      }),
    [ledgerState.ledgerRows, dcms, fcs, fes, rmCommodities, sfgCommodities]
  );

  const dateBounds = useMemo(
    () => getAvailableDateBounds(ledgerState.ledgerRows),
    [ledgerState.ledgerRows]
  );

  const dcmMap = useMemo(() => new Map(dcms.map((d) => [d.id, d])), [dcms]);
  const fcMap = useMemo(() => new Map(fcs.map((f) => [f.id, f])), [fcs]);
  const feMap = useMemo(() => new Map(fes.map((f) => [f.id, f])), [fes]);
  const rmMap = useMemo(() => new Map(rmCommodities.map((c) => [c.id, c])), [rmCommodities]);
  const sfgMap = useMemo(() => new Map(sfgCommodities.map((c) => [c.id, c])), [sfgCommodities]);

  // ---------------- PROFILE ----------------
  const updateUserProfile = useCallback(
    async (_userId, updates) => {
      const res = await apiRequest('/profile', { method: 'PATCH', body: updates });
      if (!res.ok) return res;
      if (res.user) syncCurrentUser(res.user);
      await refreshData({ silent: true });
      return res;
    },
    [refreshData, syncCurrentUser]
  );

  // ---------------- FCS ----------------
  const addFc = useCallback(
    async (form) => {
      const res = await apiRequest('/fcs', { method: 'POST', body: form });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const updateFc = useCallback(
    async (fcId, form) => {
      const res = await apiRequest(`/fcs/${encodeURIComponent(fcId)}`, { method: 'PUT', body: form });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const toggleFcStatus = useCallback(
    async (fcId) => {
      const res = await apiRequest(`/fcs/${encodeURIComponent(fcId)}/toggle`, { method: 'PATCH' });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const deleteFc = useCallback(
    async (fcId) => {
      const res = await apiRequest(`/fcs/${encodeURIComponent(fcId)}`, { method: 'DELETE' });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  // ---------------- FES ----------------
  const addFe = useCallback(
    async (form) => {
      const res = await apiRequest('/fes', { method: 'POST', body: form });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const updateFe = useCallback(
    async (feId, form) => {
      const res = await apiRequest(`/fes/${encodeURIComponent(feId)}`, { method: 'PUT', body: form });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const toggleFeStatus = useCallback(
    async (feId) => {
      const res = await apiRequest(`/fes/${encodeURIComponent(feId)}/toggle`, { method: 'PATCH' });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  // ---------------- DCMS (Admin AND FE can add!) ----------------
  const addDcm = useCallback(
    async (form) => {
      const res = await apiRequest('/dcms', { method: 'POST', body: form });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const updateDcm = useCallback(
    async (dcmId, form) => {
      const res = await apiRequest(`/dcms/${encodeURIComponent(dcmId)}`, { method: 'PUT', body: form });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const toggleDcmStatus = useCallback(
    async (dcmId) => {
      const res = await apiRequest(`/dcms/${encodeURIComponent(dcmId)}/toggle`, { method: 'PATCH' });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const deleteDcm = useCallback(
    async (dcmId) => {
      const res = await apiRequest(`/dcms/${encodeURIComponent(dcmId)}`, { method: 'DELETE' });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const updateDcmInitialBalance = useCallback(
    async (dcmId, materialType, commodityId, value, reason) => {
      const res = await apiRequest(`/dcms/${encodeURIComponent(dcmId)}/initial-balance`, {
        method: 'PUT',
        body: { materialType, commodityId, value, reason },
      });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const importDcmsFromCsvRows = useCallback(
    async (rows = []) => {
      const res = await apiRequest('/dcms/import', { method: 'POST', body: { rows } });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  // ---------------- COMMODITIES ----------------
  const addCommodity = useCallback(
    async (category, form) => {
      const res = await apiRequest(`/commodities/${category}`, { method: 'POST', body: form });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const updateCommodity = useCallback(
    async (category, id, form) => {
      const res = await apiRequest(`/commodities/${category}/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: form,
      });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const deleteCommodity = useCallback(
    async (category, id) => {
      const res = await apiRequest(`/commodities/${category}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  // ---------------- DRAFTS & SUBMISSIONS ----------------
  const saveFeDraft = useCallback(async ({ feId, date, entries, notes = '' }) => {
    const res = await apiRequest('/drafts', {
      method: 'PUT',
      body: { feId, date, entries, notes },
    });
    if (res.ok && res.draft) {
      setDailyDrafts((prev) => {
        const exists = prev.some((d) => d.feId === feId && d.date === date);
        return exists
          ? prev.map((d) => (d.feId === feId && d.date === date ? res.draft : d))
          : [...prev, res.draft];
      });
      return { ok: true, updatedAt: res.draft.updatedAt, draft: res.draft };
    }
    return res;
  }, []);

  const submitFinalDailyReport = useCallback(
    async ({ feId, date, entries, notes = '' }) => {
      const res = await apiRequest('/submissions', {
        method: 'POST',
        body: { feId, date, entries, notes },
      });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const unlockSubmission = useCallback(
    async (submissionId, reason) => {
      const res = await apiRequest(`/submissions/${encodeURIComponent(submissionId)}/unlock`, {
        method: 'POST',
        body: { reason },
      });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const applyHistoricalCorrection = useCallback(
    async ({ submissionId, entryId, updates, reason }) => {
      const res = await apiRequest(`/submissions/${encodeURIComponent(submissionId)}/correct`, {
        method: 'POST',
        body: { entryId, updates, reason },
      });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  // ---------------- SETTINGS / BACKUP / RESET ----------------
  const updateSettings = useCallback(
    async (updates) => {
      const res = await apiRequest('/settings', { method: 'PUT', body: updates });
      if (res.ok && res.settings) setSettings({ ...DEFAULT_SETTINGS, ...res.settings });
      return res;
    },
    []
  );

  const restoreFromBackupData = useCallback(
    async (data) => {
      const res = await apiRequest('/backup/restore', { method: 'POST', body: { data } });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  const resetDemoData = useCallback(async () => {
    const res = await apiRequest('/reset-seed', { method: 'POST' });
    if (res.ok) {
      await logout();
    }
    return res;
  }, [logout]);

  const value = useMemo(
    () => ({
      loading,
      refreshData,
      users,
      fcs,
      fes,
      dcms,
      rmCommodities,
      sfgCommodities,
      dailyDrafts,
      dailySubmissions,
      auditLogs,
      settings,
      dcmMap,
      fcMap,
      feMap,
      rmMap,
      sfgMap,
      ledgerRows: ledgerState.ledgerRows,
      enrichedLedgerRows,
      ledgerByKey: ledgerState.ledgerByKey,
      streamIndex: ledgerState.streamIndex,
      dateBounds,
      updateUserProfile,
      addFc,
      updateFc,
      toggleFcStatus,
      deleteFc,
      addFe,
      updateFe,
      toggleFeStatus,
      addDcm,
      updateDcm,
      toggleDcmStatus,
      deleteDcm,
      updateDcmInitialBalance,
      importDcmsFromCsvRows,
      addCommodity,
      updateCommodity,
      deleteCommodity,
      saveFeDraft,
      submitFinalDailyReport,
      unlockSubmission,
      applyHistoricalCorrection,
      updateSettings,
      restoreFromBackupData,
      resetDemoData,
    }),
    [
      loading,
      refreshData,
      users,
      fcs,
      fes,
      dcms,
      rmCommodities,
      sfgCommodities,
      dailyDrafts,
      dailySubmissions,
      auditLogs,
      settings,
      dcmMap,
      fcMap,
      feMap,
      rmMap,
      sfgMap,
      ledgerState,
      enrichedLedgerRows,
      dateBounds,
      updateUserProfile,
      addFc,
      updateFc,
      toggleFcStatus,
      deleteFc,
      addFe,
      updateFe,
      toggleFeStatus,
      addDcm,
      updateDcm,
      toggleDcmStatus,
      deleteDcm,
      updateDcmInitialBalance,
      importDcmsFromCsvRows,
      addCommodity,
      updateCommodity,
      deleteCommodity,
      saveFeDraft,
      submitFinalDailyReport,
      unlockSubmission,
      applyHistoricalCorrection,
      updateSettings,
      restoreFromBackupData,
      resetDemoData,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
