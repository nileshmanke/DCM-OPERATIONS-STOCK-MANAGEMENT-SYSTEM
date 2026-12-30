import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  applyBackupData,
  initializeAndLoadStorage,
  resetAllToDemoSeed,
  STORAGE_KEYS,
  writeStorage,
} from '../services/localStorageService';
import {
  enrichLedgerRows,
  getAvailableDateBounds,
} from '../services/reportService';
import {
  recalculateAllSubmissionsAndDrafts,
  recalculateStockLedger,
} from '../services/stockCalculationService';
import {
  buildFinalSubmission,
  buildUnlockedSubmission,
  getDraftForFeDate,
  getSubmissionForFeDate,
} from '../services/submissionService';
import { roundQty, toNum } from '../utils/calculations';
import {
  generateSequentialId,
  generateUid,
  normalizeText,
} from '../utils/formatters';

const AppDataContext = createContext(null);

function saveOrToast(key, value) {
  const res = writeStorage(key, value);
  if (!res.ok) {
    toast.error(res.error || 'Failed to persist data to Local Storage.');
  }
  return res.ok;
}

export function AppDataProvider({ children }) {
  const initialRef = useRef(null);
  if (!initialRef.current) {
    initialRef.current = initializeAndLoadStorage();
  }

  const [users, setUsers] = useState(initialRef.current.users);
  const [fcs, setFcs] = useState(initialRef.current.fcs);
  const [fes, setFes] = useState(initialRef.current.fes);
  const [dcms, setDcms] = useState(initialRef.current.dcms);
  const [rmCommodities, setRmCommodities] = useState(initialRef.current.rmCommodities);
  const [sfgCommodities, setSfgCommodities] = useState(initialRef.current.sfgCommodities);
  const [dailyDrafts, setDailyDrafts] = useState(initialRef.current.dailyDrafts);
  const [dailySubmissions, setDailySubmissions] = useState(initialRef.current.dailySubmissions);
  const [auditLogs, setAuditLogs] = useState(initialRef.current.auditLogs);
  const [settings, setSettings] = useState(initialRef.current.settings);

  // Derived deterministic stock ledger (always strictly consistent!)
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

  // Helper: persist audit log entry
  const logAudit = useCallback(
    ({ actor, action, targetType, targetId, targetLabel, details, reason = '', before = null, after = null }) => {
      const entry = {
        id: generateUid('AUD'),
        timestamp: new Date().toISOString(),
        actorId: actor?.id || 'SYSTEM',
        actorName: actor?.fullName || actor?.username || 'System',
        actorRole: actor?.role || 'admin',
        action,
        targetType,
        targetId: targetId || '',
        targetLabel: targetLabel || '',
        details: details || '',
        reason: reason || '',
        before,
        after,
      };
      setAuditLogs((prev) => {
        const next = [entry, ...prev].slice(0, 500);
        saveOrToast(STORAGE_KEYS.auditLogs, next);
        return next;
      });
      return entry;
    },
    []
  );

  // Sync ledger snapshot into Local Storage whenever ledger recalculates via actions
  const persistLedgerSnapshot = useCallback((nextDcms, nextSubs, nextDrafts) => {
    const res = recalculateStockLedger({
      dcms: nextDcms,
      submissions: nextSubs,
      drafts: nextDrafts,
      includeDrafts: true,
    });
    saveOrToast(STORAGE_KEYS.stockLedger, res.ledgerRows);
    return res;
  }, []);

  // Re-sync all submissions & drafts opening/closing stocks when historical data or initial balance changes
  const syncAndPersistAllStock = useCallback((nextDcms, nextSubs, nextDrafts) => {
    const synced = recalculateAllSubmissionsAndDrafts({
      dcms: nextDcms,
      submissions: nextSubs,
      drafts: nextDrafts,
    });
    setDailySubmissions(synced.submissions);
    setDailyDrafts(synced.drafts);
    saveOrToast(STORAGE_KEYS.dailySubmissions, synced.submissions);
    saveOrToast(STORAGE_KEYS.dailyDrafts, synced.drafts);
    saveOrToast(STORAGE_KEYS.stockLedger, synced.ledgerRows);
    return synced;
  }, []);

  // ---------------- USERS / PROFILE ----------------
  const updateUserProfile = useCallback(
    (userId, updates, actor) => {
      let updatedUser = null;
      setUsers((prev) => {
        const next = prev.map((u) => {
          if (u.id !== userId) return u;
          updatedUser = {
            ...u,
            fullName: updates.fullName !== undefined ? updates.fullName.trim() : u.fullName,
            email: updates.email !== undefined ? updates.email.trim() : u.email,
            phone: updates.phone !== undefined ? updates.phone.trim() : u.phone,
            password: updates.password ? updates.password : u.password,
            updatedAt: new Date().toISOString(),
          };
          return updatedUser;
        });
        saveOrToast(STORAGE_KEYS.users, next);
        return next;
      });

      if (updatedUser?.feId && updates.fullName !== undefined) {
        setFes((prev) => {
          const next = prev.map((f) =>
            f.id === updatedUser.feId
              ? {
                  ...f,
                  name: updatedUser.fullName,
                  email: updatedUser.email,
                  phone: updatedUser.phone,
                  updatedAt: new Date().toISOString(),
                }
              : f
          );
          saveOrToast(STORAGE_KEYS.fes, next);
          return next;
        });
      }

      logAudit({
        actor: actor || updatedUser,
        action: updates.password ? 'PROFILE_PASSWORD_UPDATED' : 'PROFILE_UPDATED',
        targetType: 'USER',
        targetId: userId,
        targetLabel: updatedUser?.fullName || userId,
        details: updates.password
          ? 'Updated account profile and password.'
          : 'Updated profile contact details.',
      });
      return updatedUser;
    },
    [logAudit]
  );

  // ---------------- FC MASTER CRUD ----------------
  const addFc = useCallback(
    (form, actor) => {
      const id = generateSequentialId('FC', fcs);
      const now = new Date().toISOString();
      const fc = {
        id,
        name: form.name.trim(),
        cluster: String(form.cluster || '').trim(),
        phone: String(form.phone || '').trim(),
        email: String(form.email || '').trim(),
        status: form.status || 'Active',
        createdAt: now,
        updatedAt: now,
      };
      const next = [...fcs, fc];
      setFcs(next);
      saveOrToast(STORAGE_KEYS.fcs, next);
      logAudit({
        actor,
        action: 'FC_CREATED',
        targetType: 'FC',
        targetId: fc.id,
        targetLabel: fc.name,
        details: `Created FC ${fc.name} (${fc.id})`,
      });
      return fc;
    },
    [fcs, logAudit]
  );

  const updateFc = useCallback(
    (fcId, form, actor) => {
      const next = fcs.map((f) =>
        f.id === fcId
          ? {
              ...f,
              name: form.name.trim(),
              cluster: String(form.cluster || '').trim(),
              phone: String(form.phone || '').trim(),
              email: String(form.email || '').trim(),
              status: form.status || f.status,
              updatedAt: new Date().toISOString(),
            }
          : f
      );
      setFcs(next);
      saveOrToast(STORAGE_KEYS.fcs, next);
      logAudit({
        actor,
        action: 'FC_UPDATED',
        targetType: 'FC',
        targetId: fcId,
        targetLabel: form.name.trim(),
        details: `Updated FC details for ${form.name.trim()}`,
      });
    },
    [fcs, logAudit]
  );

  const toggleFcStatus = useCallback(
    (fcId, actor) => {
      const target = fcs.find((f) => f.id === fcId);
      if (!target) return;
      const newStatus = target.status === 'Active' ? 'Inactive' : 'Active';
      const next = fcs.map((f) =>
        f.id === fcId ? { ...f, status: newStatus, updatedAt: new Date().toISOString() } : f
      );
      setFcs(next);
      saveOrToast(STORAGE_KEYS.fcs, next);
      logAudit({
        actor,
        action: newStatus === 'Active' ? 'FC_ACTIVATED' : 'FC_DEACTIVATED',
        targetType: 'FC',
        targetId: fcId,
        targetLabel: target.name,
        details: `Changed FC status to ${newStatus}`,
      });
    },
    [fcs, logAudit]
  );

  const deleteFc = useCallback(
    (fcId, actor) => {
      const target = fcs.find((f) => f.id === fcId);
      const assignedCount = dcms.filter((d) => d.fcId === fcId).length;
      if (assignedCount > 0) {
        return {
          ok: false,
          error: `Cannot delete ${target?.name}: ${assignedCount} DCM(s) are assigned. Reassign them first.`,
        };
      }
      const next = fcs.filter((f) => f.id !== fcId);
      setFcs(next);
      saveOrToast(STORAGE_KEYS.fcs, next);
      logAudit({
        actor,
        action: 'FC_DELETED',
        targetType: 'FC',
        targetId: fcId,
        targetLabel: target?.name || fcId,
        details: `Deleted FC ${target?.name || fcId}`,
      });
      return { ok: true };
    },
    [fcs, dcms, logAudit]
  );

  // ---------------- FE MASTER & ACCOUNT CRUD ----------------
  const addFe = useCallback(
    (form, actor) => {
      const now = new Date().toISOString();
      const feId = generateSequentialId('FE', fes);
      const userId = generateSequentialId('USR', users);
      const username = form.username.trim();
      const fullName = form.name.trim();

      const newFe = {
        id: feId,
        userId,
        name: fullName,
        username,
        fcId: form.fcId || '',
        phone: String(form.phone || '').trim(),
        email: String(form.email || '').trim(),
        status: form.status || 'Active',
        createdAt: now,
        updatedAt: now,
      };
      const newUser = {
        id: userId,
        username,
        password: form.password,
        role: 'fe',
        fullName,
        feId,
        email: newFe.email,
        phone: newFe.phone,
        status: newFe.status,
        createdAt: now,
        updatedAt: now,
      };

      const nextFes = [...fes, newFe];
      const nextUsers = [...users, newUser];
      setFes(nextFes);
      setUsers(nextUsers);
      saveOrToast(STORAGE_KEYS.fes, nextFes);
      saveOrToast(STORAGE_KEYS.users, nextUsers);

      logAudit({
        actor,
        action: 'FE_CREATED',
        targetType: 'FE',
        targetId: feId,
        targetLabel: fullName,
        details: `Created FE account "${username}" for ${fullName}`,
      });
      return newFe;
    },
    [fes, users, logAudit]
  );

  const updateFe = useCallback(
    (feId, form, actor) => {
      const targetFe = fes.find((f) => f.id === feId);
      if (!targetFe) return;
      const now = new Date().toISOString();
      const fullName = form.name.trim();
      const username = form.username.trim();

      const nextFes = fes.map((f) =>
        f.id === feId
          ? {
              ...f,
              name: fullName,
              username,
              fcId: form.fcId || '',
              phone: String(form.phone || '').trim(),
              email: String(form.email || '').trim(),
              status: form.status || f.status,
              updatedAt: now,
            }
          : f
      );
      const nextUsers = users.map((u) =>
        u.id === targetFe.userId
          ? {
              ...u,
              fullName,
              username,
              email: String(form.email || '').trim(),
              phone: String(form.phone || '').trim(),
              status: form.status || u.status,
              ...(form.password ? { password: form.password } : {}),
              updatedAt: now,
            }
          : u
      );

      setFes(nextFes);
      setUsers(nextUsers);
      saveOrToast(STORAGE_KEYS.fes, nextFes);
      saveOrToast(STORAGE_KEYS.users, nextUsers);
      logAudit({
        actor,
        action: 'FE_UPDATED',
        targetType: 'FE',
        targetId: feId,
        targetLabel: fullName,
        details: `Updated FE ${fullName} (${username})${form.password ? ' including password reset' : ''}`,
      });
    },
    [fes, users, logAudit]
  );

  const toggleFeStatus = useCallback(
    (feId, actor) => {
      const target = fes.find((f) => f.id === feId);
      if (!target) return;
      const newStatus = target.status === 'Active' ? 'Inactive' : 'Active';
      const now = new Date().toISOString();

      const nextFes = fes.map((f) =>
        f.id === feId ? { ...f, status: newStatus, updatedAt: now } : f
      );
      const nextUsers = users.map((u) =>
        u.id === target.userId ? { ...u, status: newStatus, updatedAt: now } : u
      );
      setFes(nextFes);
      setUsers(nextUsers);
      saveOrToast(STORAGE_KEYS.fes, nextFes);
      saveOrToast(STORAGE_KEYS.users, nextUsers);
      logAudit({
        actor,
        action: newStatus === 'Active' ? 'FE_ACTIVATED' : 'FE_DEACTIVATED',
        targetType: 'FE',
        targetId: feId,
        targetLabel: target.name,
        details: `Set FE account ${target.username} (${target.name}) to ${newStatus}`,
      });
    },
    [fes, users, logAudit]
  );

  // ---------------- DCM MASTER CRUD & CSV IMPORT ----------------
  const addDcm = useCallback(
    (form, actor) => {
      const now = new Date().toISOString();
      const id = generateSequentialId('DCM', dcms);
      const newDcm = {
        id,
        name: form.name.trim(),
        projectName: String(form.projectName || 'Demo DCM Network').trim(),
        cluster: String(form.cluster || '').trim(),
        subCluster: String(form.subCluster || '').trim(),
        village: String(form.village || '').trim(),
        fcId: form.fcId,
        feId: form.feId,
        status: form.status || 'Active',
        initialOpeningBalances: { ...(form.initialOpeningBalances || { RM001: 0 }) },
        initialSfgOpeningBalances: { ...(form.initialSfgOpeningBalances || {}) },
        createdAt: now,
        updatedAt: now,
      };
      const next = [...dcms, newDcm];
      setDcms(next);
      saveOrToast(STORAGE_KEYS.dcms, next);
      persistLedgerSnapshot(next, dailySubmissions, dailyDrafts);
      logAudit({
        actor,
        action: 'DCM_CREATED',
        targetType: 'DCM',
        targetId: id,
        targetLabel: newDcm.name,
        details: `Added DCM ${newDcm.name} (${id}) assigned to FC ${fcMap.get(newDcm.fcId)?.name || newDcm.fcId} & FE ${feMap.get(newDcm.feId)?.name || newDcm.feId}`,
      });
      return newDcm;
    },
    [dcms, dailySubmissions, dailyDrafts, fcMap, feMap, logAudit, persistLedgerSnapshot]
  );

  const updateDcm = useCallback(
    (dcmId, form, actor) => {
      const next = dcms.map((d) =>
        d.id === dcmId
          ? {
              ...d,
              name: form.name.trim(),
              projectName: String(form.projectName || d.projectName || 'Demo DCM Network').trim(),
              cluster: String(form.cluster ?? d.cluster ?? '').trim(),
              subCluster: String(form.subCluster ?? d.subCluster ?? '').trim(),
              village: String(form.village ?? d.village ?? '').trim(),
              fcId: form.fcId,
              feId: form.feId,
              status: form.status || d.status,
              initialOpeningBalances: form.initialOpeningBalances
                ? { ...d.initialOpeningBalances, ...form.initialOpeningBalances }
                : d.initialOpeningBalances,
              updatedAt: new Date().toISOString(),
            }
          : d
      );
      setDcms(next);
      saveOrToast(STORAGE_KEYS.dcms, next);
      persistLedgerSnapshot(next, dailySubmissions, dailyDrafts);
      logAudit({
        actor,
        action: 'DCM_UPDATED',
        targetType: 'DCM',
        targetId: dcmId,
        targetLabel: form.name.trim(),
        details: `Updated DCM ${form.name.trim()} (${dcmId})`,
      });
    },
    [dcms, dailySubmissions, dailyDrafts, logAudit, persistLedgerSnapshot]
  );

  const toggleDcmStatus = useCallback(
    (dcmId, actor) => {
      const target = dcms.find((d) => d.id === dcmId);
      if (!target) return;
      const newStatus = target.status === 'Active' ? 'Inactive' : 'Active';
      const next = dcms.map((d) =>
        d.id === dcmId ? { ...d, status: newStatus, updatedAt: new Date().toISOString() } : d
      );
      setDcms(next);
      saveOrToast(STORAGE_KEYS.dcms, next);
      logAudit({
        actor,
        action: newStatus === 'Active' ? 'DCM_ACTIVATED' : 'DCM_DEACTIVATED',
        targetType: 'DCM',
        targetId: dcmId,
        targetLabel: target.name,
        details: `Changed DCM status to ${newStatus}`,
      });
    },
    [dcms, logAudit]
  );

  const deleteDcm = useCallback(
    (dcmId, actor) => {
      const target = dcms.find((d) => d.id === dcmId);
      const next = dcms.filter((d) => d.id !== dcmId);
      setDcms(next);
      saveOrToast(STORAGE_KEYS.dcms, next);
      persistLedgerSnapshot(next, dailySubmissions, dailyDrafts);
      logAudit({
        actor,
        action: 'DCM_DELETED',
        targetType: 'DCM',
        targetId: dcmId,
        targetLabel: target?.name || dcmId,
        details: `Deleted DCM ${target?.name || dcmId} from master directory`,
      });
    },
    [dcms, dailySubmissions, dailyDrafts, logAudit, persistLedgerSnapshot]
  );

  const updateDcmInitialBalance = useCallback(
    (dcmId, materialType, commodityId, value, reason, actor) => {
      const target = dcms.find((d) => d.id === dcmId);
      if (!target) return;
      const qty = Math.max(0, roundQty(toNum(value)));
      const prevVal =
        materialType === 'SFG'
          ? toNum(target.initialSfgOpeningBalances?.[commodityId])
          : toNum(target.initialOpeningBalances?.[commodityId]);

      const nextDcms = dcms.map((d) => {
        if (d.id !== dcmId) return d;
        if (materialType === 'SFG') {
          return {
            ...d,
            initialSfgOpeningBalances: { ...(d.initialSfgOpeningBalances || {}), [commodityId]: qty },
            updatedAt: new Date().toISOString(),
          };
        }
        return {
          ...d,
          initialOpeningBalances: { ...(d.initialOpeningBalances || {}), [commodityId]: qty },
          updatedAt: new Date().toISOString(),
        };
      });

      setDcms(nextDcms);
      saveOrToast(STORAGE_KEYS.dcms, nextDcms);
      // Cascade recalculate ALL subsequent dates across submissions & drafts!
      syncAndPersistAllStock(nextDcms, dailySubmissions, dailyDrafts);

      const commName =
        materialType === 'SFG' ? sfgMap.get(commodityId)?.name : rmMap.get(commodityId)?.name;
      logAudit({
        actor,
        action: 'INITIAL_OPENING_BALANCE_UPDATED',
        targetType: 'STOCK',
        targetId: dcmId,
        targetLabel: `${target.name} · ${commName || commodityId}`,
        details: `Updated initial opening balance (${materialType}) from ${prevVal} kg to ${qty} kg. All subsequent opening/closing stocks recalculated.`,
        reason: reason || 'Admin stock configuration',
        before: prevVal,
        after: qty,
      });
    },
    [dcms, dailySubmissions, dailyDrafts, rmMap, sfgMap, syncAndPersistAllStock, logAudit]
  );

  const importDcmsFromCsvRows = useCallback(
    (rows = [], actor) => {
      const existingNames = new Set(dcms.map((d) => normalizeText(d.name)));
      let nextFcs = [...fcs];
      let nextFes = [...fes];
      let nextUsers = [...users];
      let nextDcms = [...dcms];
      let addedCount = 0;
      let skippedDuplicates = 0;
      let createdFcs = 0;
      let createdFes = 0;

      const fcLookup = new Map(nextFcs.map((f) => [normalizeText(f.name), f]));
      const feLookup = new Map(nextFes.map((f) => [normalizeText(f.name), f]));
      const now = new Date().toISOString();

      for (const row of rows) {
        const dcmName = String(
          row['DCM Name'] || row['dcm_name'] || row['Name'] || row['name'] || ''
        ).trim();
        if (!dcmName) continue;
        const norm = normalizeText(dcmName);
        if (existingNames.has(norm)) {
          skippedDuplicates += 1;
          continue;
        }
        existingNames.add(norm);

        const fcName = String(row['FC Name'] || row['fc_name'] || row['FC'] || '').trim();
        const feName = String(row['FE Name'] || row['fe_name'] || row['FE'] || '').trim();
        let fc = fcName ? fcLookup.get(normalizeText(fcName)) : nextFcs[0];
        if (!fc && fcName) {
          const fcId = generateSequentialId('FC', nextFcs);
          fc = {
            id: fcId,
            name: fcName,
            cluster: String(row['Cluster'] || '').trim(),
            phone: '',
            email: '',
            status: 'Active',
            createdAt: now,
          };
          nextFcs.push(fc);
          fcLookup.set(normalizeText(fcName), fc);
          createdFcs += 1;
        }

        let fe = feName ? feLookup.get(normalizeText(feName)) : nextFes[0];
        if (!fe && feName) {
          const feId = generateSequentialId('FE', nextFes);
          const userId = generateSequentialId('USR', nextUsers);
          const uname = `fe${nextFes.length + 1}`;
          fe = {
            id: feId,
            userId,
            name: feName,
            username: uname,
            fcId: fc?.id || '',
            phone: '',
            email: '',
            status: 'Active',
            createdAt: now,
          };
          nextFes.push(fe);
          nextUsers.push({
            id: userId,
            username: uname,
            password: 'FE@123',
            role: 'fe',
            fullName: feName,
            feId,
            email: '',
            phone: '',
            status: 'Active',
            createdAt: now,
            updatedAt: now,
          });
          feLookup.set(normalizeText(feName), fe);
          createdFes += 1;
        }

        const id = generateSequentialId('DCM', nextDcms);
        nextDcms.push({
          id,
          name: dcmName,
          projectName: String(row['Project Name'] || row['Project'] || 'Demo DCM Network').trim(),
          cluster: String(row['Cluster'] || '').trim(),
          subCluster: String(row['Sub-Cluster'] || '').trim(),
          village: String(row['Village'] || '').trim(),
          fcId: fc?.id || nextFcs[0]?.id || '',
          feId: fe?.id || nextFes[0]?.id || '',
          status: String(row['Status'] || 'Active').trim() === 'Inactive' ? 'Inactive' : 'Active',
          initialOpeningBalances: { RM001: 0 },
          createdAt: now,
          updatedAt: now,
        });
        addedCount += 1;
      }

      if (createdFcs > 0) {
        setFcs(nextFcs);
        saveOrToast(STORAGE_KEYS.fcs, nextFcs);
      }
      if (createdFes > 0) {
        setFes(nextFes);
        setUsers(nextUsers);
        saveOrToast(STORAGE_KEYS.fes, nextFes);
        saveOrToast(STORAGE_KEYS.users, nextUsers);
      }
      if (addedCount > 0) {
        setDcms(nextDcms);
        saveOrToast(STORAGE_KEYS.dcms, nextDcms);
        logAudit({
          actor,
          action: 'DCM_CSV_IMPORT',
          targetType: 'DCM',
          targetId: 'CSV',
          targetLabel: 'Bulk CSV Import',
          details: `Imported ${addedCount} new unique DCMs (${skippedDuplicates} duplicates skipped, ${createdFcs} FCs & ${createdFes} FEs created).`,
        });
      }
      return { addedCount, skippedDuplicates, createdFcs, createdFes };
    },
    [dcms, fcs, fes, users, logAudit]
  );

  // ---------------- COMMODITY CRUD (STRICTLY SEPARATED RM vs SFG) ----------------
  const addCommodity = useCallback(
    (category, form, actor) => {
      const isSfg = category === 'SFG';
      const list = isSfg ? sfgCommodities : rmCommodities;
      const prefix = isSfg ? 'SFG' : 'RM';
      const id = generateSequentialId(prefix, list);
      const item = {
        id,
        name: form.name.trim(),
        unit: 'kg',
        ...(isSfg ? { avgBagWeightKg: toNum(form.avgBagWeightKg) || 10 } : {}),
        description: String(form.description || '').trim(),
        status: form.status || 'Active',
        isDefault: false,
        createdAt: new Date().toISOString(),
      };
      const next = [...list, item];
      if (isSfg) {
        setSfgCommodities(next);
        saveOrToast(STORAGE_KEYS.sfgCommodities, next);
      } else {
        setRmCommodities(next);
        saveOrToast(STORAGE_KEYS.rmCommodities, next);
      }
      logAudit({
        actor,
        action: isSfg ? 'SFG_COMMODITY_CREATED' : 'RM_COMMODITY_CREATED',
        targetType: 'COMMODITY',
        targetId: id,
        targetLabel: `${item.name} (${category})`,
        details: `Added ${category} commodity "${item.name}"`,
      });
      return item;
    },
    [rmCommodities, sfgCommodities, logAudit]
  );

  const updateCommodity = useCallback(
    (category, id, form, actor) => {
      const isSfg = category === 'SFG';
      const list = isSfg ? sfgCommodities : rmCommodities;
      const next = list.map((c) =>
        c.id === id
          ? {
              ...c,
              name: form.name.trim(),
              ...(isSfg ? { avgBagWeightKg: toNum(form.avgBagWeightKg) || c.avgBagWeightKg || 10 } : {}),
              description: String(form.description || '').trim(),
              status: form.status || c.status,
              updatedAt: new Date().toISOString(),
            }
          : c
      );
      if (isSfg) {
        setSfgCommodities(next);
        saveOrToast(STORAGE_KEYS.sfgCommodities, next);
      } else {
        setRmCommodities(next);
        saveOrToast(STORAGE_KEYS.rmCommodities, next);
      }
      logAudit({
        actor,
        action: isSfg ? 'SFG_COMMODITY_UPDATED' : 'RM_COMMODITY_UPDATED',
        targetType: 'COMMODITY',
        targetId: id,
        targetLabel: `${form.name.trim()} (${category})`,
        details: `Updated ${category} commodity "${form.name.trim()}"`,
      });
    },
    [rmCommodities, sfgCommodities, logAudit]
  );

  const deleteCommodity = useCallback(
    (category, id, actor) => {
      const isSfg = category === 'SFG';
      const list = isSfg ? sfgCommodities : rmCommodities;
      const target = list.find((c) => c.id === id);
      const isUsed = ledgerState.ledgerRows.some(
        (r) => r.materialType === category && r.commodityId === id
      );
      if (isUsed) {
        return {
          ok: false,
          error: `Cannot delete "${target?.name}" because historical entries reference it. You can mark it Inactive instead.`,
        };
      }
      const next = list.filter((c) => c.id !== id);
      if (isSfg) {
        setSfgCommodities(next);
        saveOrToast(STORAGE_KEYS.sfgCommodities, next);
      } else {
        setRmCommodities(next);
        saveOrToast(STORAGE_KEYS.rmCommodities, next);
      }
      logAudit({
        actor,
        action: isSfg ? 'SFG_COMMODITY_DELETED' : 'RM_COMMODITY_DELETED',
        targetType: 'COMMODITY',
        targetId: id,
        targetLabel: `${target?.name || id} (${category})`,
        details: `Deleted ${category} commodity "${target?.name || id}"`,
      });
      return { ok: true };
    },
    [rmCommodities, sfgCommodities, ledgerState.ledgerRows, logAudit]
  );

  // ---------------- FE DRAFTS, FINAL SUBMISSION, LOCKING & ADMIN UNLOCK ----------------
  const saveFeDraft = useCallback(
    ({ feId, date, entries, notes = '' }) => {
      const existingSub = getSubmissionForFeDate(dailySubmissions, feId, date);
      if (existingSub && existingSub.locked) {
        return { ok: false, error: 'Report is submitted and locked. Draft cannot be saved.' };
      }

      const now = new Date().toISOString();
      const cleaned = entries.map((e) => {
        const copy = { ...e };
        delete copy._openingMeta;
        return copy;
      });

      const existingDraft = getDraftForFeDate(dailyDrafts, feId, date);
      let nextDrafts;
      if (existingDraft) {
        nextDrafts = dailyDrafts.map((d) =>
          d.feId === feId && d.date === date
            ? {
                ...d,
                entries: cleaned,
                notes,
                updatedAt: now,
                savedCount: (d.savedCount || 0) + 1,
              }
            : d
        );
      } else {
        nextDrafts = [
          ...dailyDrafts,
          {
            id: generateUid('DRF'),
            feId,
            date,
            entries: cleaned,
            notes,
            updatedAt: now,
            savedCount: 1,
          },
        ];
      }

      setDailyDrafts(nextDrafts);
      const ok = saveOrToast(STORAGE_KEYS.dailyDrafts, nextDrafts);
      persistLedgerSnapshot(dcms, dailySubmissions, nextDrafts);
      return { ok, updatedAt: now };
    },
    [dailySubmissions, dailyDrafts, dcms, persistLedgerSnapshot]
  );

  const submitFinalDailyReport = useCallback(
    ({ feId, date, entries, notes = '', actor }) => {
      const fe = feMap.get(feId);
      if (!fe) return { ok: false, error: 'FE record not found.' };
      const existingSub = getSubmissionForFeDate(dailySubmissions, feId, date);
      if (existingSub && existingSub.locked) {
        return { ok: false, error: 'This date is already submitted and locked.' };
      }

      let submission;
      try {
        submission = buildFinalSubmission({
          existingSubmission: existingSub,
          fe,
          date,
          entries,
          notes,
          actorName: actor?.fullName || fe.name,
        });
      } catch (err) {
        return { ok: false, error: err.message };
      }

      const nextSubs = existingSub
        ? dailySubmissions.map((s) => (s.id === existingSub.id ? submission : s))
        : [...dailySubmissions, submission];
      // Clear draft once locked into submission
      const nextDrafts = dailyDrafts.filter((d) => !(d.feId === feId && d.date === date));

      // Recalculate downstream opening/closing stocks across ALL dates!
      syncAndPersistAllStock(dcms, nextSubs, nextDrafts);

      logAudit({
        actor,
        action: submission.status === 'Resubmitted' ? 'REPORT_RESUBMITTED' : 'REPORT_SUBMITTED',
        targetType: 'SUBMISSION',
        targetId: submission.id,
        targetLabel: `${fe.name} · ${date}`,
        details: `${submission.status} daily report (v${submission.version}) with ${submission.entries.length} records across ${submission.summary.dcmCount} DCMs. RM Inward: ${submission.summary.rmInward} kg, Processing: ${submission.summary.rmProcessing} kg, Wastage: ${submission.summary.rmWastage} kg, SFG Dispatch: ${submission.summary.sfgDispatchKg} kg.`,
      });

      return { ok: true, submission };
    },
    [feMap, dailySubmissions, dailyDrafts, dcms, syncAndPersistAllStock, logAudit]
  );

  const unlockSubmission = useCallback(
    (submissionId, reason, actor) => {
      if (actor?.role !== 'admin') {
        return { ok: false, error: 'Only Administrators can unlock submitted reports.' };
      }
      if (!reason || !reason.trim()) {
        return { ok: false, error: 'A reason is required to unlock a submitted report.' };
      }
      const target = dailySubmissions.find((s) => s.id === submissionId);
      if (!target) return { ok: false, error: 'Submission not found.' };
      if (!target.locked) return { ok: false, error: 'Submission is already unlocked.' };

      const unlocked = buildUnlockedSubmission(target, actor, reason);
      const nextSubs = dailySubmissions.map((s) => (s.id === submissionId ? unlocked : s));

      // Seed the FE's editable draft with the unlocked submission entries so they can correct immediately
      const existingDraft = getDraftForFeDate(dailyDrafts, target.feId, target.date);
      const draftEntries = (target.entries || []).map((e) => ({ ...e }));
      const nextDrafts = existingDraft
        ? dailyDrafts.map((d) =>
            d.feId === target.feId && d.date === target.date
              ? { ...d, entries: draftEntries, updatedAt: new Date().toISOString() }
              : d
          )
        : [
            ...dailyDrafts,
            {
              id: generateUid('DRF'),
              feId: target.feId,
              date: target.date,
              entries: draftEntries,
              notes: target.notes || '',
              updatedAt: new Date().toISOString(),
              savedCount: 1,
            },
          ];

      setDailySubmissions(nextSubs);
      setDailyDrafts(nextDrafts);
      saveOrToast(STORAGE_KEYS.dailySubmissions, nextSubs);
      saveOrToast(STORAGE_KEYS.dailyDrafts, nextDrafts);
      persistLedgerSnapshot(dcms, nextSubs, nextDrafts);

      logAudit({
        actor,
        action: 'REPORT_UNLOCKED',
        targetType: 'SUBMISSION',
        targetId: submissionId,
        targetLabel: `${target.feName} · ${target.date}`,
        details: `Admin unlocked v${target.version} report for correction and resubmission.`,
        reason: reason.trim(),
      });

      return { ok: true, submission: unlocked };
    },
    [dailySubmissions, dailyDrafts, dcms, persistLedgerSnapshot, logAudit]
  );

  // Authorized Admin historical correction (updates entry & cascades stock recalculation to all future dates!)
  const applyHistoricalCorrection = useCallback(
    ({ submissionId, entryId, updates, reason, actor }) => {
      if (actor?.role !== 'admin') {
        return { ok: false, error: 'Only Administrators can perform historical corrections.' };
      }
      if (!reason || !reason.trim()) {
        return { ok: false, error: 'A mandatory reason is required for audit trail.' };
      }
      const sub = dailySubmissions.find((s) => s.id === submissionId);
      if (!sub) return { ok: false, error: 'Submission record not found.' };
      const oldEntry = (sub.entries || []).find((e) => e.id === entryId);
      if (!oldEntry) return { ok: false, error: 'Entry not found inside submission.' };

      const now = new Date().toISOString();
      const updatedEntry = {
        ...oldEntry,
        inward: roundQty(toNum(updates.inward ?? oldEntry.inward)),
        processing: roundQty(toNum(updates.processing ?? oldEntry.processing)),
        wastage: roundQty(toNum(updates.wastage ?? oldEntry.wastage)),
        sfgDispatchKg:
          oldEntry.materialType === 'SFG'
            ? roundQty(toNum(updates.sfgDispatchKg ?? oldEntry.sfgDispatchKg))
            : 0,
        sfgDispatchBags:
          oldEntry.materialType === 'SFG'
            ? Math.round(toNum(updates.sfgDispatchBags ?? oldEntry.sfgDispatchBags))
            : 0,
        remarks: updates.remarks !== undefined ? updates.remarks : oldEntry.remarks,
      };

      const originalSnapshot = sub.originalSnapshot || {
        version: sub.version || 1,
        submittedAt: sub.submittedAt,
        submittedBy: sub.submittedBy,
        entries: sub.entries,
        summary: sub.summary,
      };
      const priorHistory =
        Array.isArray(sub.history) && sub.history.length > 0
          ? sub.history
          : [
              {
                version: sub.version || 1,
                action: 'Submitted',
                timestamp: sub.submittedAt,
                actor: sub.submittedBy,
                reason: 'Original submission',
                entries: sub.entries,
                summary: sub.summary,
              },
            ];

      const nextEntries = sub.entries.map((e) => (e.id === entryId ? updatedEntry : e));
      const nextSub = {
        ...sub,
        version: (sub.version || 1) + 1,
        originalSnapshot,
        entries: nextEntries,
        history: [
          ...priorHistory,
          {
            version: (sub.version || 1) + 1,
            action: 'Admin Historical Correction',
            timestamp: now,
            actor: actor?.fullName || actor?.username || 'Admin',
            reason: reason.trim(),
            entries: nextEntries,
          },
        ],
      };

      const nextSubs = dailySubmissions.map((s) => (s.id === submissionId ? nextSub : s));

      // Validate no negative stock across entire downstream cascade before persisting (unless allowed)
      const cascade = recalculateAllSubmissionsAndDrafts({
        dcms,
        submissions: nextSubs,
        drafts: dailyDrafts,
      });

      if (!settings.allowNegativeStock) {
        const negativeRow = cascade.ledgerRows.find(
          (r) =>
            r.dcmId === oldEntry.dcmId &&
            r.materialType === oldEntry.materialType &&
            r.commodityId === oldEntry.commodityId &&
            r.date >= sub.date &&
            r.closingStock < -0.001
        );
        if (negativeRow) {
          return {
            ok: false,
            error: `Correction rejected: causes negative closing stock (${negativeRow.closingStock} kg) on ${negativeRow.date}. Adjust subsequent entries or inward first.`,
          };
        }
      }

      setDailySubmissions(cascade.submissions);
      setDailyDrafts(cascade.drafts);
      saveOrToast(STORAGE_KEYS.dailySubmissions, cascade.submissions);
      saveOrToast(STORAGE_KEYS.dailyDrafts, cascade.drafts);
      saveOrToast(STORAGE_KEYS.stockLedger, cascade.ledgerRows);

      const dcmName = dcmMap.get(oldEntry.dcmId)?.name || oldEntry.dcmId;
      logAudit({
        actor,
        action: 'HISTORICAL_STOCK_CORRECTION',
        targetType: 'STOCK',
        targetId: entryId,
        targetLabel: `${dcmName} · ${sub.date}`,
        details: `Corrected historical entry (${oldEntry.materialType}) and recalculated subsequent opening balances.`,
        reason: reason.trim(),
        before: {
          inward: oldEntry.inward,
          processing: oldEntry.processing,
          wastage: oldEntry.wastage,
          sfgDispatchKg: oldEntry.sfgDispatchKg,
          sfgDispatchBags: oldEntry.sfgDispatchBags,
        },
        after: {
          inward: updatedEntry.inward,
          processing: updatedEntry.processing,
          wastage: updatedEntry.wastage,
          sfgDispatchKg: updatedEntry.sfgDispatchKg,
          sfgDispatchBags: updatedEntry.sfgDispatchBags,
        },
      });
      return { ok: true };
    },
    [dailySubmissions, dailyDrafts, dcms, settings.allowNegativeStock, dcmMap, logAudit]
  );

  // ---------------- SETTINGS, BACKUP, RESTORE, RESET ----------------
  const updateSettings = useCallback(
    (updates, actor) => {
      const next = { ...settings, ...updates };
      setSettings(next);
      saveOrToast(STORAGE_KEYS.settings, next);
      logAudit({
        actor,
        action: 'SETTINGS_UPDATED',
        targetType: 'SETTINGS',
        targetId: 'sgms_settings',
        targetLabel: 'Application Settings',
        details: `Updated settings: ${Object.keys(updates).join(', ')}`,
      });
    },
    [settings, logAudit]
  );

  const restoreFromBackupData = useCallback(
    (data, actor) => {
      const res = applyBackupData(data);
      if (!res.ok) return res;
      const s = res.state;
      setUsers(s.users);
      setFcs(s.fcs);
      setFes(s.fes);
      setDcms(s.dcms);
      setRmCommodities(s.rmCommodities);
      setSfgCommodities(s.sfgCommodities);
      setDailyDrafts(s.dailyDrafts);
      setDailySubmissions(s.dailySubmissions);
      setAuditLogs(s.auditLogs);
      setSettings(s.settings);
      logAudit({
        actor,
        action: 'BACKUP_RESTORED',
        targetType: 'SYSTEM',
        targetId: 'LOCAL_STORAGE',
        targetLabel: 'JSON Backup Restore',
        details: `Restored ${s.dcms.length} DCMs, ${s.fes.length} FEs, and ${s.dailySubmissions.length} submissions.`,
      });
      return { ok: true };
    },
    [logAudit]
  );

  const resetDemoData = useCallback(
    (actor) => {
      const s = resetAllToDemoSeed();
      setUsers(s.users);
      setFcs(s.fcs);
      setFes(s.fes);
      setDcms(s.dcms);
      setRmCommodities(s.rmCommodities);
      setSfgCommodities(s.sfgCommodities);
      setDailyDrafts(s.dailyDrafts);
      setDailySubmissions(s.dailySubmissions);
      setAuditLogs(s.auditLogs);
      setSettings(s.settings);
      logAudit({
        actor,
        action: 'DEMO_DATA_RESET',
        targetType: 'SYSTEM',
        targetId: 'LOCAL_STORAGE',
        targetLabel: 'Reset to Fresh 100 Dummy DCM Seed',
        details: `Reset database to ${s.dcms.length} fresh unique dummy DCMs with zero pre-filled daily entries.`,
      });
      return { ok: true };
    },
    [logAudit]
  );

  const value = useMemo(
    () => ({
      // Collections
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
      // Derived maps & ledger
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
      // Actions
      logAudit,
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
      logAudit,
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
