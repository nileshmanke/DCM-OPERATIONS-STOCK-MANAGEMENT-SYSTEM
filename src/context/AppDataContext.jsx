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
  const { currentUser, initialBootstrap, consumeInitialBootstrap, syncCurrentUser, logout } = useAuth();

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

  const applyBootstrap = useCallback((res) => {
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
  }, []);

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
    applyBootstrap(res);
    if (!silent) setLoading(false);
    return res;
  }, [applyBootstrap]);

  useEffect(() => {
    if (currentUser?.id) {
      // Reuse bootstrap returned directly by POST /api/auth/login -> ZERO redundant fetch!
      if (initialBootstrap) {
        applyBootstrap(initialBootstrap);
        consumeInitialBootstrap();
      } else {
        refreshData();
      }
    } else {
      clearData();
    }
  }, [currentUser?.id, initialBootstrap, applyBootstrap, consumeInitialBootstrap, refreshData, clearData]);

  // Derived deterministic ledger index (always instant in memory, matches backend stockEngine 1:1!)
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

  const prependAudit = useCallback((log) => {
    if (log) setAuditLogs((prev) => [log, ...prev].slice(0, 300));
  }, []);

  // ---------------- PROFILE ----------------
  const updateUserProfile = useCallback(
    async (_userId, updates) => {
      const res = await apiRequest('/profile', { method: 'PATCH', body: updates });
      if (!res.ok) return res;
      if (res.user) {
        syncCurrentUser(res.user);
        setUsers((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)));
        if (res.user.feId) {
          setFes((prev) =>
            prev.map((f) =>
              f.id === res.user.feId
                ? { ...f, name: res.user.fullName, email: res.user.email, phone: res.user.phone }
                : f
            )
          );
        }
      }
      return res;
    },
    [syncCurrentUser]
  );

  // ---------------- FCS (instant state patches!) ----------------
  const addFc = useCallback(async (form) => {
    const res = await apiRequest('/fcs', { method: 'POST', body: form });
    if (res.ok && res.fc) setFcs((prev) => [...prev, res.fc]);
    return res;
  }, []);

  const updateFc = useCallback(async (fcId, form) => {
    const res = await apiRequest(`/fcs/${encodeURIComponent(fcId)}`, { method: 'PUT', body: form });
    if (res.ok && res.fc) setFcs((prev) => prev.map((f) => (f.id === fcId ? res.fc : f)));
    return res;
  }, []);

  const toggleFcStatus = useCallback(async (fcId) => {
    const res = await apiRequest(`/fcs/${encodeURIComponent(fcId)}/toggle`, { method: 'PATCH' });
    if (res.ok && res.fc) setFcs((prev) => prev.map((f) => (f.id === fcId ? res.fc : f)));
    return res;
  }, []);

  const deleteFc = useCallback(async (fcId) => {
    const res = await apiRequest(`/fcs/${encodeURIComponent(fcId)}`, { method: 'DELETE' });
    if (res.ok) setFcs((prev) => prev.filter((f) => f.id !== fcId));
    return res;
  }, []);

  // ---------------- FES (instant state patches!) ----------------
  const addFe = useCallback(async (form) => {
    const res = await apiRequest('/fes', { method: 'POST', body: form });
    if (res.ok && res.fe) {
      setFes((prev) => [...prev, res.fe]);
      if (res.user) setUsers((prev) => [...prev, res.user]);
    }
    return res;
  }, []);

  const updateFe = useCallback(async (feId, form) => {
    const res = await apiRequest(`/fes/${encodeURIComponent(feId)}`, { method: 'PUT', body: form });
    if (res.ok && res.fe) {
      setFes((prev) => prev.map((f) => (f.id === feId ? res.fe : f)));
      if (res.user) setUsers((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)));
    }
    return res;
  }, []);

  const toggleFeStatus = useCallback(async (feId) => {
    const res = await apiRequest(`/fes/${encodeURIComponent(feId)}/toggle`, { method: 'PATCH' });
    if (res.ok && res.fe) {
      setFes((prev) => prev.map((f) => (f.id === feId ? res.fe : f)));
      setUsers((prev) =>
        prev.map((u) => (u.id === res.fe.userId ? { ...u, status: res.fe.status } : u))
      );
    }
    return res;
  }, []);

  // ---------------- DCMS (instant state patches!) ----------------
  const addDcm = useCallback(async (form) => {
    const res = await apiRequest('/dcms', { method: 'POST', body: form });
    if (res.ok && res.dcm) setDcms((prev) => [...prev, res.dcm]);
    return res;
  }, []);

  const updateDcm = useCallback(async (dcmId, form) => {
    const res = await apiRequest(`/dcms/${encodeURIComponent(dcmId)}`, { method: 'PUT', body: form });
    if (res.ok && res.dcm) setDcms((prev) => prev.map((d) => (d.id === dcmId ? res.dcm : d)));
    return res;
  }, []);

  const toggleDcmStatus = useCallback(async (dcmId) => {
    const res = await apiRequest(`/dcms/${encodeURIComponent(dcmId)}/toggle`, { method: 'PATCH' });
    if (res.ok && res.dcm) setDcms((prev) => prev.map((d) => (d.id === dcmId ? res.dcm : d)));
    return res;
  }, []);

  const deleteDcm = useCallback(async (dcmId) => {
    const res = await apiRequest(`/dcms/${encodeURIComponent(dcmId)}`, { method: 'DELETE' });
    if (res.ok) setDcms((prev) => prev.filter((d) => d.id !== dcmId));
    return res;
  }, []);

  const updateDcmInitialBalance = useCallback(
    async (dcmId, materialType, commodityId, value, reason) => {
      const res = await apiRequest(`/dcms/${encodeURIComponent(dcmId)}/initial-balance`, {
        method: 'PUT',
        body: { materialType, commodityId, value, reason },
      });
      if (res.ok && res.dcm) {
        setDcms((prev) => prev.map((d) => (d.id === dcmId ? res.dcm : d)));
      }
      return res;
    },
    []
  );

  const importDcmsFromCsvRows = useCallback(
    async (rows = []) => {
      const res = await apiRequest('/dcms/import', { method: 'POST', body: { rows } });
      if (res.ok) await refreshData({ silent: true });
      return res;
    },
    [refreshData]
  );

  // ---------------- COMMODITIES (instant state patches!) ----------------
  const addCommodity = useCallback(async (category, form) => {
    const res = await apiRequest(`/commodities/${category}`, { method: 'POST', body: form });
    if (res.ok && res.commodity) {
      if (category === 'SFG') setSfgCommodities((prev) => [...prev, res.commodity]);
      else setRmCommodities((prev) => [...prev, res.commodity]);
    }
    return res;
  }, []);

  const updateCommodity = useCallback(async (category, id, form) => {
    const res = await apiRequest(`/commodities/${category}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: form,
    });
    if (res.ok && res.commodity) {
      if (category === 'SFG') {
        setSfgCommodities((prev) => prev.map((c) => (c.id === id ? res.commodity : c)));
      } else {
        setRmCommodities((prev) => prev.map((c) => (c.id === id ? res.commodity : c)));
      }
    }
    return res;
  }, []);

  const deleteCommodity = useCallback(async (category, id) => {
    const res = await apiRequest(`/commodities/${category}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      if (category === 'SFG') setSfgCommodities((prev) => prev.filter((c) => c.id !== id));
      else setRmCommodities((prev) => prev.filter((c) => c.id !== id));
    }
    return res;
  }, []);

  // ---------------- DRAFTS & SUBMISSIONS (instant state patches!) ----------------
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
      if (res.ok && res.submission) {
        setDailySubmissions((prev) => {
          const exists = prev.some((s) => s.id === res.submission.id || (s.feId === feId && s.date === date));
          return exists
            ? prev.map((s) =>
                s.id === res.submission.id || (s.feId === feId && s.date === date)
                  ? res.submission
                  : s
              )
            : [...prev, res.submission];
        });
        setDailyDrafts((prev) => prev.filter((d) => !(d.feId === feId && d.date === date)));
        prependAudit(res.auditLog);
      }
      return res;
    },
    [prependAudit]
  );

  const unlockSubmission = useCallback(
    async (submissionId, reason) => {
      const res = await apiRequest(`/submissions/${encodeURIComponent(submissionId)}/unlock`, {
        method: 'POST',
        body: { reason },
      });
      if (res.ok && res.submission) {
        setDailySubmissions((prev) =>
          prev.map((s) => (s.id === submissionId ? res.submission : s))
        );
        if (res.draft) {
          setDailyDrafts((prev) => {
            const exists = prev.some((d) => d.feId === res.draft.feId && d.date === res.draft.date);
            return exists
              ? prev.map((d) =>
                  d.feId === res.draft.feId && d.date === res.draft.date ? res.draft : d
                )
              : [...prev, res.draft];
          });
        }
        prependAudit(res.auditLog);
      }
      return res;
    },
    [prependAudit]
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
  const updateSettings = useCallback(async (updates) => {
    const res = await apiRequest('/settings', { method: 'PUT', body: updates });
    if (res.ok && res.settings) setSettings({ ...DEFAULT_SETTINGS, ...res.settings });
    return res;
  }, []);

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
