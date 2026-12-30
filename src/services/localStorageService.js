import { DEMO_USERS } from '../data/demoUsers';
import {
  INITIAL_RM_COMMODITIES,
  INITIAL_SFG_COMMODITIES,
} from '../data/initialCommodityData';
import {
  DCM_SOURCE_META,
  INITIAL_DCMS,
  INITIAL_FCS,
  INITIAL_FES,
} from '../data/initialDcmData';
import { downloadFile, getTodayISO } from '../utils/formatters';
import { recalculateStockLedger } from './stockCalculationService';

// Bumped to 2.0.0 so any browser caching the old v1 CSV seed automatically migrates
// to the fresh 100 unique dummy DCMs clean slate.
export const SCHEMA_VERSION = '2.0.0';

// Exact Local Storage keys required by specification
export const STORAGE_KEYS = {
  users: 'sgms_users',
  sessions: 'sgms_sessions',
  dcms: 'sgms_dcms',
  fcs: 'sgms_fcs',
  fes: 'sgms_fes',
  rmCommodities: 'sgms_rm_commodities',
  sfgCommodities: 'sgms_sfg_commodities',
  dailyDrafts: 'sgms_daily_drafts',
  dailySubmissions: 'sgms_daily_submissions',
  stockLedger: 'sgms_stock_ledger',
  auditLogs: 'sgms_audit_logs',
  settings: 'sgms_settings',
};

export function readStorage(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Failed reading Local Storage key "${key}":`, err);
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    return { ok: true, bytes: serialized.length };
  } catch (err) {
    console.error(`Failed writing Local Storage key "${key}":`, err);
    return {
      ok: false,
      error:
        err?.name === 'QuotaExceededError'
          ? 'Browser Local Storage quota exceeded. Please export a backup and clear older logs.'
          : err?.message || 'Unable to save to Local Storage.',
    };
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message };
  }
}

export function buildDefaultSettings() {
  return {
    schemaVersion: SCHEMA_VERSION,
    appName: 'S4S DCM Operations & Stock Management',
    organization: 'Demo DCM Network',
    weightUnit: 'kg',
    allowNegativeStock: false,
    autoSaveEnabled: true,
    autoSaveDelayMs: 600,
    demoSeedDate: getTodayISO(),
    seedMeta: {
      seededAt: new Date().toISOString(),
      ...DCM_SOURCE_META,
    },
  };
}

export function buildSeedBundle() {
  const users = DEMO_USERS.map((u) => ({ ...u }));
  const fcs = INITIAL_FCS.map((f) => ({ ...f }));
  const fes = INITIAL_FES.map((f) => ({ ...f }));
  const dcms = INITIAL_DCMS.map((d) => ({
    ...d,
    initialOpeningBalances: { ...(d.initialOpeningBalances || {}) },
    initialSfgOpeningBalances: { ...(d.initialSfgOpeningBalances || {}) },
  }));
  const rmCommodities = INITIAL_RM_COMMODITIES.map((c) => ({ ...c }));
  const sfgCommodities = INITIAL_SFG_COMMODITIES.map((c) => ({ ...c }));

  // Fresh operational slate: zero pre-filled historical entries
  const dailyDrafts = [];
  const dailySubmissions = [];
  const stockLedger = [];
  const settings = buildDefaultSettings();
  const auditLogs = [
    {
      id: 'AUD-SEED-002',
      timestamp: new Date().toISOString(),
      actorId: 'SYSTEM',
      actorName: 'System Bootstrap',
      actorRole: 'admin',
      action: 'FRESH_DUMMY_SEED_INITIALIZED',
      targetType: 'MASTER_DATA',
      targetId: 'dummy-fresh-100',
      targetLabel: 'Fresh 100 Unique Dummy DCMs',
      details: `Initialized clean workspace with ${dcms.length} unique dummy DCMs (all assigned to fe1), ${fcs.length} demo FCs, ${fes.length} demo FEs, and zero pre-filled daily entries.`,
      reason: 'Fresh Version 2.0 Local Storage demo slate',
    },
  ];

  return {
    users,
    fcs,
    fes,
    dcms,
    rmCommodities,
    sfgCommodities,
    dailyDrafts,
    dailySubmissions,
    stockLedger,
    auditLogs,
    settings,
  };
}

/**
 * Loads all data from Local Storage.
 * - Seeds fresh 100 dummy DCMs on first visit.
 * - Automatically migrates browsers still holding the old v1.0.0 data.csv seed.
 * - Never erases user-created data once on SCHEMA_VERSION 2.0.0.
 */
export function initializeAndLoadStorage() {
  const existingSettings = readStorage(STORAGE_KEYS.settings, null);
  const hasCoreData =
    window.localStorage.getItem(STORAGE_KEYS.dcms) !== null &&
    window.localStorage.getItem(STORAGE_KEYS.users) !== null;
  const isLegacyCsvSeed =
    existingSettings &&
    (existingSettings.schemaVersion !== SCHEMA_VERSION ||
      existingSettings.seedMeta?.sourceFile === 'data.csv');

  if (!hasCoreData || !existingSettings || isLegacyCsvSeed) {
    const seed = buildSeedBundle();
    writeStorage(STORAGE_KEYS.users, seed.users);
    writeStorage(STORAGE_KEYS.fcs, seed.fcs);
    writeStorage(STORAGE_KEYS.fes, seed.fes);
    writeStorage(STORAGE_KEYS.dcms, seed.dcms);
    writeStorage(STORAGE_KEYS.rmCommodities, seed.rmCommodities);
    writeStorage(STORAGE_KEYS.sfgCommodities, seed.sfgCommodities);
    writeStorage(STORAGE_KEYS.dailyDrafts, seed.dailyDrafts);
    writeStorage(STORAGE_KEYS.dailySubmissions, seed.dailySubmissions);
    writeStorage(STORAGE_KEYS.stockLedger, seed.stockLedger);
    writeStorage(STORAGE_KEYS.auditLogs, seed.auditLogs);
    writeStorage(STORAGE_KEYS.settings, seed.settings);
    // Drop stale session if migrating from old seed so user logs into fresh accounts cleanly
    if (isLegacyCsvSeed) {
      removeStorage(STORAGE_KEYS.sessions);
    }
    return seed;
  }

  const users = readStorage(STORAGE_KEYS.users, DEMO_USERS);
  const fcs = readStorage(STORAGE_KEYS.fcs, INITIAL_FCS);
  const fes = readStorage(STORAGE_KEYS.fes, INITIAL_FES);
  const dcms = readStorage(STORAGE_KEYS.dcms, INITIAL_DCMS);
  const rmCommodities = readStorage(STORAGE_KEYS.rmCommodities, INITIAL_RM_COMMODITIES);
  const sfgCommodities = readStorage(STORAGE_KEYS.sfgCommodities, INITIAL_SFG_COMMODITIES);
  const dailyDrafts = readStorage(STORAGE_KEYS.dailyDrafts, []);
  const dailySubmissions = readStorage(STORAGE_KEYS.dailySubmissions, []);
  const auditLogs = readStorage(STORAGE_KEYS.auditLogs, []);
  const settings = { ...buildDefaultSettings(), ...existingSettings, schemaVersion: SCHEMA_VERSION };

  const { ledgerRows } = recalculateStockLedger({
    dcms,
    submissions: dailySubmissions,
    drafts: dailyDrafts,
    includeDrafts: true,
  });
  writeStorage(STORAGE_KEYS.stockLedger, ledgerRows);

  return {
    users,
    fcs,
    fes,
    dcms,
    rmCommodities,
    sfgCommodities,
    dailyDrafts,
    dailySubmissions,
    stockLedger: ledgerRows,
    auditLogs,
    settings,
  };
}

export function resetAllToDemoSeed() {
  const seed = buildSeedBundle();
  writeStorage(STORAGE_KEYS.users, seed.users);
  writeStorage(STORAGE_KEYS.fcs, seed.fcs);
  writeStorage(STORAGE_KEYS.fes, seed.fes);
  writeStorage(STORAGE_KEYS.dcms, seed.dcms);
  writeStorage(STORAGE_KEYS.rmCommodities, seed.rmCommodities);
  writeStorage(STORAGE_KEYS.sfgCommodities, seed.sfgCommodities);
  writeStorage(STORAGE_KEYS.dailyDrafts, seed.dailyDrafts);
  writeStorage(STORAGE_KEYS.dailySubmissions, seed.dailySubmissions);
  writeStorage(STORAGE_KEYS.stockLedger, seed.stockLedger);
  writeStorage(STORAGE_KEYS.auditLogs, seed.auditLogs);
  writeStorage(STORAGE_KEYS.settings, seed.settings);
  return seed;
}

export function getStorageUsageReport() {
  const estimatedQuotaBytes = 5 * 1024 * 1024;
  const items = Object.entries(STORAGE_KEYS).map(([name, key]) => {
    const raw = window.localStorage.getItem(key) || '';
    const bytes = raw.length * 2;
    const jsonBytes = new Blob([raw]).size;
    return { name, key, bytes: jsonBytes, utf16Bytes: bytes };
  });
  const totalBytes = items.reduce((acc, i) => acc + i.bytes, 0);
  const totalUtf16Bytes = items.reduce((acc, i) => acc + i.utf16Bytes, 0);
  return {
    items,
    totalBytes,
    totalUtf16Bytes,
    estimatedQuotaBytes,
    usagePct: Math.min(100, (totalBytes / estimatedQuotaBytes) * 100),
  };
}

export function exportFullBackupJson() {
  const payload = {
    app: 'DCM Operations & Stock Management System',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      [STORAGE_KEYS.users]: readStorage(STORAGE_KEYS.users, []),
      [STORAGE_KEYS.fcs]: readStorage(STORAGE_KEYS.fcs, []),
      [STORAGE_KEYS.fes]: readStorage(STORAGE_KEYS.fes, []),
      [STORAGE_KEYS.dcms]: readStorage(STORAGE_KEYS.dcms, []),
      [STORAGE_KEYS.rmCommodities]: readStorage(STORAGE_KEYS.rmCommodities, []),
      [STORAGE_KEYS.sfgCommodities]: readStorage(STORAGE_KEYS.sfgCommodities, []),
      [STORAGE_KEYS.dailyDrafts]: readStorage(STORAGE_KEYS.dailyDrafts, []),
      [STORAGE_KEYS.dailySubmissions]: readStorage(STORAGE_KEYS.dailySubmissions, []),
      [STORAGE_KEYS.stockLedger]: readStorage(STORAGE_KEYS.stockLedger, []),
      [STORAGE_KEYS.auditLogs]: readStorage(STORAGE_KEYS.auditLogs, []),
      [STORAGE_KEYS.settings]: readStorage(STORAGE_KEYS.settings, buildDefaultSettings()),
    },
  };
  const filename = `dcm-ops-backup-${getTodayISO()}.json`;
  downloadFile(JSON.stringify(payload, null, 2), filename, 'application/json');
  return { filename, bytes: JSON.stringify(payload).length };
}

export function parseAndValidateBackup(jsonString) {
  let parsed;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    return { valid: false, error: 'Invalid JSON file format.' };
  }
  const data = parsed?.data || parsed;
  const required = [
    STORAGE_KEYS.users,
    STORAGE_KEYS.dcms,
    STORAGE_KEYS.fcs,
    STORAGE_KEYS.fes,
    STORAGE_KEYS.rmCommodities,
    STORAGE_KEYS.sfgCommodities,
  ];
  const missing = required.filter((k) => !Array.isArray(data?.[k]));
  if (missing.length > 0) {
    return {
      valid: false,
      error: `Backup is missing required collections: ${missing.join(', ')}`,
    };
  }
  return {
    valid: true,
    schemaVersion: parsed?.schemaVersion || 'unknown',
    exportedAt: parsed?.exportedAt || null,
    data,
    counts: {
      dcms: data[STORAGE_KEYS.dcms]?.length || 0,
      fes: data[STORAGE_KEYS.fes]?.length || 0,
      fcs: data[STORAGE_KEYS.fcs]?.length || 0,
      submissions: data[STORAGE_KEYS.dailySubmissions]?.length || 0,
      drafts: data[STORAGE_KEYS.dailyDrafts]?.length || 0,
    },
  };
}

export function applyBackupData(data) {
  const keysToRestore = [
    STORAGE_KEYS.users,
    STORAGE_KEYS.fcs,
    STORAGE_KEYS.fes,
    STORAGE_KEYS.dcms,
    STORAGE_KEYS.rmCommodities,
    STORAGE_KEYS.sfgCommodities,
    STORAGE_KEYS.dailyDrafts,
    STORAGE_KEYS.dailySubmissions,
    STORAGE_KEYS.auditLogs,
    STORAGE_KEYS.settings,
  ];
  for (const k of keysToRestore) {
    if (data[k] !== undefined) {
      const res = writeStorage(k, data[k]);
      if (!res.ok) return res;
    }
  }
  const reloaded = initializeAndLoadStorage();
  return { ok: true, state: reloaded };
}
