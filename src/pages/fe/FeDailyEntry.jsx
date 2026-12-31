import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Info,
  Loader2,
  Lock,
  LockOpen,
  Plus,
  Printer,
  Save,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AddDcmModal } from '../../components/forms/AddDcmModal';
import { SubmissionReviewModal } from '../../components/forms/SubmissionReviewModal';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  computeEntryStocksForDate,
  getOpeningStockForDate,
} from '../../services/stockCalculationService';
import {
  getDraftForFeDate,
  getSubmissionForFeDate,
} from '../../services/submissionService';
import { roundQty, summarizeEntries, toNum } from '../../utils/calculations';
import {
  addDaysISO,
  formatBags,
  formatDate,
  formatDateTime,
  formatKg,
  formatNumber,
  generateUid,
  getTodayISO,
} from '../../utils/formatters';
import { validateStockEntry } from '../../utils/validators';

export function FeDailyEntry() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDate = searchParams.get('date') || getTodayISO();
  const focusDcm = searchParams.get('dcm') || '';

  const { currentUser, currentFe } = useAuth();
  const {
    dcms,
    fcs,
    fcMap,
    rmCommodities,
    sfgCommodities,
    dailyDrafts,
    dailySubmissions,
    streamIndex,
    settings,
    addDcm,
    saveFeDraft,
    submitFinalDailyReport,
  } = useAppData();

  const feId = currentFe?.id || currentUser?.feId;
  const activeRm = useMemo(
    () => rmCommodities.filter((c) => c.status === 'Active'),
    [rmCommodities]
  );
  const activeSfg = useMemo(
    () => sfgCommodities.filter((c) => c.status === 'Active'),
    [sfgCommodities]
  );

  const assignedDcms = useMemo(
    () =>
      dcms
        .filter((d) => d.feId === feId && d.status === 'Active')
        .sort((a, b) => a.name.localeCompare(b.name)),
    [dcms, feId]
  );
  const dcmMap = useMemo(() => new Map(dcms.map((d) => [d.id, d])), [dcms]);

  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [entries, setEntries] = useState([]);
  const [notes, setNotes] = useState('');
  const [isDirty, setIsDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [saveState, setSaveState] = useState('idle'); // 'idle' | 'saving' | 'saved'

  // Filters
  const [searchQuery, setSearchQuery] = useState(focusDcm ? dcmMap.get(focusDcm)?.name || '' : '');
  const [fcFilter, setFcFilter] = useState('ALL');
  const [completionFilter, setCompletionFilter] = useState('ALL'); // 'ALL' | 'COMPLETED' | 'PENDING' | 'ERRORS'
  const [expandedCards, setExpandedCards] = useState(() => new Set(focusDcm ? [focusDcm] : []));
  const [bulkRmId, setBulkRmId] = useState(() => activeRm[0]?.id || 'RM001');
  const [bulkSfgId, setBulkSfgId] = useState(() => activeSfg[0]?.id || 'SFG001');

  // Modals
  const [reviewOpen, setReviewOpen] = useState(false);
  const [viewLockedOpen, setViewLockedOpen] = useState(false);
  const [addDcmOpen, setAddDcmOpen] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [dupPrompt, setDupPrompt] = useState(null); // { dcmId, materialType, commodityId, onConfirm }

  const autoSaveTimerRef = useRef(null);
  const loadedKeyRef = useRef('');

  const submission = useMemo(
    () => getSubmissionForFeDate(dailySubmissions, feId, selectedDate),
    [dailySubmissions, feId, selectedDate]
  );
  const isLocked = Boolean(submission && submission.locked);
  const isUnlocked = Boolean(submission && !submission.locked && submission.status === 'Unlocked');

  // Collect any same-date entries from OTHER FEs (edge case protection)
  const otherSameDateEntries = useMemo(() => {
    const out = [];
    for (const s of dailySubmissions) {
      if (s.date === selectedDate && s.feId !== feId && s.locked) {
        out.push(...(s.entries || []));
      }
    }
    return out;
  }, [dailySubmissions, selectedDate, feId]);

  // Cancel pending autosave helper
  const cancelAutoSave = useCallback(() => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
  }, []);

  // Load entries for the selected (feId, date)
  useEffect(() => {
    const key = `${feId}|${selectedDate}|${isLocked ? `L${submission?.version}` : 'E'}`;
    if (loadedKeyRef.current === key) return;
    loadedKeyRef.current = key;
    cancelAutoSave();
    setIsDirty(false);
    setSaveState('idle');

    if (isLocked && submission) {
      setEntries((submission.entries || []).map((e) => ({ ...e })));
      setNotes(submission.notes || '');
      setLastSavedAt(submission.submittedAt);
      return;
    }

    const draft = getDraftForFeDate(dailyDrafts, feId, selectedDate);
    if (draft) {
      setEntries((draft.entries || []).map((e) => ({ ...e })));
      setNotes(draft.notes || '');
      setLastSavedAt(draft.updatedAt);
      setSaveState('saved');
    } else if (isUnlocked && submission) {
      setEntries((submission.entries || []).map((e) => ({ ...e })));
      setNotes(submission.notes || '');
      setLastSavedAt(submission.unlockedAt);
    } else {
      setEntries([]);
      setNotes('');
      setLastSavedAt(null);
    }
  }, [feId, selectedDate, isLocked, isUnlocked, submission, dailyDrafts, cancelAutoSave]);

  // Clean up timer on unmount
  useEffect(() => () => cancelAutoSave(), [cancelAutoSave]);

  // Keep query string synced with selectedDate
  const handleDateChange = async (nextDate) => {
    if (!nextDate) return;
    // Flush dirty draft to MongoDB Atlas before switching dates so nothing is ever lost!
    if (isDirty && !isLocked) {
      cancelAutoSave();
      const flushRes = await saveFeDraft({ feId, date: selectedDate, entries, notes });
      if (flushRes.ok) toast.info(`Draft for ${formatDate(selectedDate)} saved to MongoDB.`);
    }
    setSelectedDate(nextDate);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('date', nextDate);
    setSearchParams(nextParams, { replace: true });
  };

  // Compute live sequential opening & closing stocks for every row
  const computedEntries = useMemo(
    () =>
      computeEntryStocksForDate({
        entries,
        date: selectedDate,
        streamIndex,
        dcmMap,
        otherSameDateEntries,
      }),
    [entries, selectedDate, streamIndex, dcmMap, otherSameDateEntries]
  );

  // Validate every computed row
  const entryValidations = useMemo(() => {
    const map = new Map();
    for (const row of computedEntries) {
      map.set(
        row.id,
        validateStockEntry(row, { allowNegativeStock: settings?.allowNegativeStock })
      );
    }
    return map;
  }, [computedEntries, settings?.allowNegativeStock]);

  const invalidEntryCount = useMemo(
    () => [...entryValidations.values()].filter((v) => !v.valid).length,
    [entryValidations]
  );

  // Group entries by dcmId
  const entriesByDcm = useMemo(() => {
    const map = new Map();
    for (const e of computedEntries) {
      if (!map.has(e.dcmId)) map.set(e.dcmId, []);
      map.get(e.dcmId).push(e);
    }
    return map;
  }, [computedEntries]);

  // Debounced auto-save to MongoDB Atlas whenever entries or notes change
  useEffect(() => {
    if (!isDirty || isLocked) return undefined;
    cancelAutoSave();
    setSaveState('saving');
    autoSaveTimerRef.current = setTimeout(async () => {
      const res = await saveFeDraft({ feId, date: selectedDate, entries, notes });
      if (res.ok) {
        setLastSavedAt(res.updatedAt);
        setSaveState('saved');
        setIsDirty(false);
      } else {
        setSaveState('idle');
        toast.error(res.error || 'Auto-save failed.');
      }
    }, settings?.autoSaveDelayMs || 600);
    return () => cancelAutoSave();
  }, [entries, notes, isDirty, isLocked, feId, selectedDate, saveFeDraft, cancelAutoSave, settings?.autoSaveDelayMs]);

  const handleManualSaveDraft = async () => {
    if (isLocked || isSavingDraft || isSubmittingReport) return;
    cancelAutoSave();
    setIsSavingDraft(true);
    setSaveState('saving');
    try {
      const res = await saveFeDraft({ feId, date: selectedDate, entries, notes });
      if (res.ok) {
        setLastSavedAt(res.updatedAt);
        setSaveState('saved');
        setIsDirty(false);
        toast.success(`Draft saved to MongoDB Atlas for ${formatDate(selectedDate)}.`);
      } else {
        setSaveState('idle');
        toast.error(res.error || 'Failed to save draft.');
      }
    } finally {
      setIsSavingDraft(false);
    }
  };

  // Create a fresh entry row for a DCM
  const createRowObject = (dcmId, materialType, commodityId, isSeparateTx = false) => {
    const dcm = dcmMap.get(dcmId);
    return {
      id: generateUid('E'),
      dcmId,
      feId,
      fcId: dcm?.fcId || '',
      materialType,
      commodityId,
      openingStock: 0,
      inward: '',
      processing: '',
      wastage: '',
      closingStock: 0,
      sfgDispatchKg: '',
      sfgDispatchBags: '',
      remarks: '',
      isSeparateTx,
      createdAt: new Date().toISOString(),
    };
  };

  const addRowForDcm = (dcmId, materialType = 'RM', specificCommodityId = null) => {
    if (isLocked) return;
    const pool = materialType === 'SFG' ? activeSfg : activeRm;
    if (!pool.length) {
      toast.error(`No active ${materialType} commodities configured by Admin.`);
      return;
    }
    const existing = entries.filter((e) => e.dcmId === dcmId && e.materialType === materialType);
    const usedIds = new Set(existing.map((e) => e.commodityId));

    // Default to first unused commodity in this category; if all used, prompt duplicate check
    const chosenId =
      specificCommodityId ||
      pool.find((c) => !usedIds.has(c.id))?.id ||
      pool[0].id;

    if (usedIds.has(chosenId)) {
      const commName = pool.find((c) => c.id === chosenId)?.name || chosenId;
      setDupPrompt({
        dcmName: dcmMap.get(dcmId)?.name || dcmId,
        materialType,
        commName,
        onConfirm: () => {
          setEntries((prev) => [...prev, createRowObject(dcmId, materialType, chosenId, true)]);
          setIsDirty(true);
          setExpandedCards((prev) => new Set(prev).add(dcmId));
          setDupPrompt(null);
          toast.info(`Added separate ${materialType} transaction for ${commName}.`);
        },
      });
      return;
    }

    setEntries((prev) => [...prev, createRowObject(dcmId, materialType, chosenId, false)]);
    setIsDirty(true);
    setExpandedCards((prev) => new Set(prev).add(dcmId));
  };

  const updateRowField = (rowId, field, value) => {
    if (isLocked) return;
    const target = entries.find((e) => e.id === rowId);
    if (!target) return;

    if (field === 'materialType') {
      const pool = value === 'SFG' ? activeSfg : activeRm;
      const nextCommId = pool[0]?.id || '';
      const hasDup = entries.some(
        (e) =>
          e.id !== rowId &&
          e.dcmId === target.dcmId &&
          e.materialType === value &&
          e.commodityId === nextCommId
      );
      const applySwitch = (isSep) => {
        setEntries((prev) =>
          prev.map((e) =>
            e.id === rowId
              ? {
                  ...e,
                  materialType: value,
                  commodityId: nextCommId,
                  sfgDispatchKg: value === 'SFG' ? e.sfgDispatchKg : '',
                  sfgDispatchBags: value === 'SFG' ? e.sfgDispatchBags : '',
                  isSeparateTx: isSep,
                }
              : e
          )
        );
        setIsDirty(true);
      };
      if (hasDup) {
        const commName = pool[0]?.name || nextCommId;
        setDupPrompt({
          dcmName: dcmMap.get(target.dcmId)?.name || target.dcmId,
          materialType: value,
          commName,
          onConfirm: () => {
            applySwitch(true);
            setDupPrompt(null);
          },
        });
        return;
      }
      applySwitch(false);
      return;
    }

    if (field === 'commodityId') {
      const pool = target.materialType === 'SFG' ? activeSfg : activeRm;
      const hasDup = entries.some(
        (e) =>
          e.id !== rowId &&
          e.dcmId === target.dcmId &&
          e.materialType === target.materialType &&
          e.commodityId === value
      );
      if (hasDup) {
        const commName = pool.find((c) => c.id === value)?.name || value;
        setDupPrompt({
          dcmName: dcmMap.get(target.dcmId)?.name || target.dcmId,
          materialType: target.materialType,
          commName,
          onConfirm: () => {
            setEntries((prev) =>
              prev.map((e) =>
                e.id === rowId ? { ...e, commodityId: value, isSeparateTx: true } : e
              )
            );
            setIsDirty(true);
            setDupPrompt(null);
          },
        });
        return;
      }
    }

    setEntries((prev) =>
      prev.map((e) => (e.id === rowId ? { ...e, [field]: value } : e))
    );
    setIsDirty(true);
  };

  const removeRow = (rowId) => {
    if (isLocked) return;
    setEntries((prev) => prev.filter((e) => e.id !== rowId));
    setIsDirty(true);
  };

  // Pre-seed quick RM or SFG rows for all pending DCMs so FE can fill all 100 DCMs day-wise in seconds!
  const initializePendingRows = (materialType = 'RM') => {
    if (isLocked) return;
    const pool = materialType === 'SFG' ? activeSfg : activeRm;
    if (!pool.length) {
      toast.error(`No active ${materialType} commodities available.`);
      return;
    }
    const chosenId =
      materialType === 'SFG'
        ? (pool.some((c) => c.id === bulkSfgId) ? bulkSfgId : pool[0].id)
        : (pool.some((c) => c.id === bulkRmId) ? bulkRmId : pool[0].id);
    const chosenName = pool.find((c) => c.id === chosenId)?.name || chosenId;
    const targetScope = visibleDcms.length < assignedDcms.length ? visibleDcms : assignedDcms;
    const dcmWithSameComm = new Set(
      entries
        .filter((e) => e.materialType === materialType && e.commodityId === chosenId)
        .map((e) => e.dcmId)
    );
    const toAdd = targetScope
      .filter((d) => !dcmWithSameComm.has(d.id))
      .map((d) => createRowObject(d.id, materialType, chosenId, false));
    if (!toAdd.length) {
      toast.info(`All visible DCMs already have a ${materialType} (${chosenName}) row for ${formatDate(selectedDate)}.`);
      return;
    }
    setEntries((prev) => [...prev, ...toAdd]);
    setIsDirty(true);
    toast.success(`Prepared ${toAdd.length} ${materialType} (${chosenName}) rows for ${formatDate(selectedDate)} with auto carried-forward opening stocks.`);
  };

  // Completion stats across ALL assigned DCMs
  const completedDcmIds = useMemo(
    () => new Set(entries.map((e) => e.dcmId)),
    [entries]
  );
  const completedDcmCount = useMemo(
    () => assignedDcms.filter((d) => completedDcmIds.has(d.id)).length,
    [assignedDcms, completedDcmIds]
  );
  const pendingDcmCount = Math.max(0, assignedDcms.length - completedDcmCount);

  const dailyTotals = useMemo(
    () => summarizeEntries(computedEntries),
    [computedEntries]
  );

  // FC dropdown options
  const fcOptions = useMemo(() => {
    const ids = new Set(assignedDcms.map((d) => d.fcId));
    return [...ids].map((id) => ({ id, name: fcMap.get(id)?.name || id }));
  }, [assignedDcms, fcMap]);

  // Filtered DCM list
  const visibleDcms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assignedDcms.filter((d) => {
      if (fcFilter !== 'ALL' && d.fcId !== fcFilter) return false;
      if (q && !d.name.toLowerCase().includes(q) && !d.cluster?.toLowerCase().includes(q) && !d.village?.toLowerCase().includes(q)) {
        return false;
      }
      const dRows = entriesByDcm.get(d.id) || [];
      if (completionFilter === 'COMPLETED' && dRows.length === 0) return false;
      if (completionFilter === 'PENDING' && dRows.length > 0) return false;
      if (completionFilter === 'ERRORS' && !dRows.some((r) => !entryValidations.get(r.id)?.valid)) {
        return false;
      }
      return true;
    });
  }, [assignedDcms, fcFilter, searchQuery, completionFilter, entriesByDcm, entryValidations]);

  const handleOpenSubmitReview = () => {
    if (isLocked) return;
    if (entries.length === 0) {
      toast.error('Please add at least one DCM operational entry before submitting.');
      return;
    }
    if (invalidEntryCount > 0) {
      toast.error(`Please fix ${invalidEntryCount} validation error(s) (check negative closing stock) before submitting.`);
      setCompletionFilter('ERRORS');
      return;
    }
    setReviewOpen(true);
  };

  const handleConfirmFinalSubmit = async () => {
    if (isSubmittingReport) return;
    cancelAutoSave();
    setIsSubmittingReport(true);
    try {
      // Normalize blank inputs to 0 for final locked submission
      const normalized = computedEntries.map((e) => ({
        ...e,
        inward: roundQty(toNum(e.inward)),
        processing: roundQty(toNum(e.processing)),
        wastage: roundQty(toNum(e.wastage)),
        sfgDispatchKg: e.materialType === 'SFG' ? roundQty(toNum(e.sfgDispatchKg)) : 0,
        sfgDispatchBags: e.materialType === 'SFG' ? Math.round(toNum(e.sfgDispatchBags)) : 0,
      }));

      const res = await submitFinalDailyReport({
        feId,
        date: selectedDate,
        entries: normalized,
        notes,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      loadedKeyRef.current = ''; // Force reload into locked mode
      setReviewOpen(false);
      setIsDirty(false);
      toast.success(`Daily report for ${formatDate(selectedDate)} submitted & locked in MongoDB Atlas!`);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleAddDcmInline = async (payload) => {
    const res = await addDcm(payload);
    if (!res.ok) {
      toast.error(res.error || 'Failed to add DCM.');
      return res;
    }
    toast.success(`Added DCM "${payload.name}" (${res.dcm?.id}). Ready for entry!`);
    return res;
  };

  const toggleCard = (dcmId) => {
    setExpandedCards((prev) => {
      const next = new Set(prev);
      if (next.has(dcmId)) next.delete(dcmId);
      else next.add(dcmId);
      return next;
    });
  };

  const getDcmPreviewOpening = (dcm) => {
    if (!activeRm.length) return null;
    return getOpeningStockForDate({
      streamIndex,
      dcm,
      dcmId: dcm.id,
      materialType: 'RM',
      commodityId: activeRm[0].id,
      targetDate: selectedDate,
    });
  };

  return (
    <div className="space-y-5 pb-10">
      <PageHeader
        title="Daily Operational Entry"
        subtitle={`Enter RM & SFG activity for ${currentUser?.fullName}'s assigned collection centres.`}
        badge={
          <StatusBadge
            status={isLocked ? submission.status : isUnlocked ? 'Unlocked' : entries.length > 0 ? 'Draft' : 'Not Started'}
            label={isLocked ? 'Submitted & Locked' : isUnlocked ? 'Unlocked for Correction' : entries.length > 0 ? 'Draft' : 'Not Started'}
            size="md"
          />
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setAddDcmOpen(true)}
              className="erp-btn-secondary text-xs"
              title="Add a new DCM centre assigned to your account"
            >
              <Plus className="h-4 w-4 text-emerald-600" />
              Add DCM
            </button>
            {isLocked ? (
              <>
                <button type="button" onClick={() => setViewLockedOpen(true)} className="erp-btn-secondary">
                  View Locked Summary
                </button>
                <button type="button" onClick={() => window.print()} className="erp-btn-navy">
                  <Printer className="h-4 w-4" />
                  Print Report
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={isSavingDraft || isSubmittingReport}
                  onClick={handleManualSaveDraft}
                  className="erp-btn-secondary"
                >
                  {isSavingDraft ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {isSavingDraft ? 'Saving...' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  disabled={isSubmittingReport || isSavingDraft}
                  onClick={handleOpenSubmitReview}
                  className="erp-btn-primary"
                >
                  {isSubmittingReport ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {isSubmittingReport ? 'Submitting...' : 'Submit Final Daily Report'}
                </button>
              </>
            )}
          </>
        }
      />

      {/* Step 1: Prominent Date Selector + Auto-save Status */}
      <div className="erp-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Step 1 · Select Operational Date
            </p>
            <div className="mt-1 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleDateChange(addDaysISO(selectedDate, -1))}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                title="Previous day"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="rounded-xl border-2 border-emerald-500/70 bg-emerald-50/40 px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleDateChange(addDaysISO(selectedDate, 1))}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                title="Next day"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              {selectedDate !== getTodayISO() && (
                <button
                  type="button"
                  onClick={() => handleDateChange(getTodayISO())}
                  className="ml-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Today
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="text-right">
            <p className="font-semibold text-slate-700">
              {completedDcmCount} / {assignedDcms.length} DCMs entered
            </p>
            <p className="text-slate-500">
              {pendingDcmCount > 0 ? `${pendingDcmCount} pending` : 'All DCMs covered'}
            </p>
          </div>
          <div className="h-8 w-px bg-slate-200 hidden sm:block" />
          <div className="flex items-center gap-2 text-slate-500">
            {isLocked ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <Lock className="h-4 w-4" /> Locked
              </span>
            ) : saveState === 'saving' ? (
              <span className="text-sky-600 font-medium">Auto-saving locally...</span>
            ) : lastSavedAt ? (
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Saved {formatDateTime(lastSavedAt)}
              </span>
            ) : (
              <span>Unsaved</span>
            )}
          </div>
        </div>
      </div>

      {/* Lock / Unlock Status Banners */}
      {isLocked && (
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-50 to-teal-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-emerald-900">
                Submitted &amp; Locked — {formatDate(selectedDate)} (v{submission.version})
              </h3>
              <p className="mt-0.5 text-xs text-emerald-800/90">
                Submitted by <strong>{submission.submittedBy}</strong> on{' '}
                <strong>{formatDateTime(submission.submittedAt)}</strong>. All editing inputs are disabled. Only an Administrator can unlock this report with an audit reason.
              </p>
            </div>
          </div>
        </div>
      )}

      {isUnlocked && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
            <LockOpen className="h-5 w-5" />
          </div>
          <div className="text-xs text-amber-900">
            <h3 className="text-sm font-bold">Report Unlocked by Admin for Correction</h3>
            <p className="mt-0.5">
              Unlocked by <strong>{submission.unlockedBy}</strong> on{' '}
              <strong>{formatDateTime(submission.unlockedAt)}</strong>. Reason:{' '}
              <em>“{submission.unlockReason}”</em>. Make your corrections and click{' '}
              <strong>Submit Final Daily Report</strong> to resubmit and re-lock.
            </p>
          </div>
        </div>
      )}

      {invalidEntryCount > 0 && !isLocked && (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>
            {invalidEntryCount} row(s) have validation errors (e.g. negative closing stock). Resolve them before final submission.
          </span>
        </div>
      )}

      {/* Formula & Separation Reminder */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-300/50 bg-sky-400/10 px-4 py-2.5 text-xs text-sky-950 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] no-print">
        <span className="flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0 text-blue-600" />
          <strong>Stock Formula:</strong> Closing = (Opening + Inward) − (Processing + Wastage) · Opening auto-carries from previous valid closing stock · SFG Dispatch is strictly independent of RM stock.
        </span>
      </div>

      {/* Day-Wise Bulk Prepare Bar (for quickly entering all 100 DCMs) */}
      {!isLocked && (
        <div className="erp-card flex flex-col gap-3 border-emerald-300/50 bg-gradient-to-r from-emerald-300/20 via-white/55 to-violet-300/15 p-3.5 lg:flex-row lg:items-center lg:justify-between no-print">
          <div className="text-xs text-slate-700">
            <p className="font-bold text-slate-900">
              Bulk Day-Wise Entry Helper ({visibleDcms.length < assignedDcms.length ? `${visibleDcms.length} filtered DCMs` : `All ${assignedDcms.length} DCMs`})
            </p>
            <p className="text-[11px] text-slate-500">
              Pick a commodity to prepare rows across all displayed DCMs for <strong>{formatDate(selectedDate)}</strong>, or click <strong>+ RM / + SFG</strong> on individual rows.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-2 py-1">
              <select
                value={bulkRmId}
                onChange={(e) => setBulkRmId(e.target.value)}
                className="bg-transparent text-xs font-semibold text-blue-800 focus:outline-none"
                aria-label="RM commodity for bulk prepare"
              >
                {activeRm.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => initializePendingRows('RM')}
                className="rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700 whitespace-nowrap"
              >
                + Prepare {visibleDcms.length} RM
              </button>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl border border-violet-200 bg-white px-2 py-1">
              <select
                value={bulkSfgId}
                onChange={(e) => setBulkSfgId(e.target.value)}
                className="bg-transparent text-xs font-semibold text-violet-800 focus:outline-none"
                aria-label="SFG commodity for bulk prepare"
              >
                {activeSfg.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => initializePendingRows('SFG')}
                className="rounded-lg bg-violet-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-violet-700 whitespace-nowrap"
              >
                + Prepare {visibleDcms.length} SFG
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="erp-card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between no-print">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search DCM name, cluster, village..."
              className="erp-input py-1.5 pl-9 text-xs"
            />
          </div>
          <select
            value={fcFilter}
            onChange={(e) => setFcFilter(e.target.value)}
            className="erp-input w-auto py-1.5 text-xs"
          >
            <option value="ALL">All FCs</option>
            {fcOptions.map((fc) => (
              <option key={fc.id} value={fc.id}>{fc.name}</option>
            ))}
          </select>
          <select
            value={completionFilter}
            onChange={(e) => setCompletionFilter(e.target.value)}
            className="erp-input w-auto py-1.5 text-xs"
          >
            <option value="ALL">All DCMs ({assignedDcms.length})</option>
            <option value="COMPLETED">Entered / Saved ({completedDcmCount})</option>
            <option value="PENDING">Pending ({pendingDcmCount})</option>
            <option value="ERRORS">With Errors ({invalidEntryCount})</option>
          </select>
        </div>
        <span className="text-xs font-medium text-slate-500">
          Showing {visibleDcms.length} DCMs · {computedEntries.length} rows
        </span>
      </div>

      {/* ---------------- DESKTOP DATA-ENTRY TABLE ---------------- */}
      <div className="hidden md:block erp-card overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full min-w-[880px] border-collapse text-left text-xs">
            <thead className="glass-hero-dark text-[10px] font-bold uppercase tracking-wider text-slate-100">
              <tr>
                <th className="px-3 py-3 w-[23%]">DCM Name</th>
                <th className="px-1.5 py-3 w-[8%]">Type</th>
                <th className="px-1.5 py-3 w-[15%]">Commodity</th>
                <th className="px-1.5 py-3 text-right w-[9%]">Opening (kg)</th>
                <th className="px-1.5 py-3 text-right w-[9%]">Inward (kg)</th>
                <th className="px-1.5 py-3 text-right w-[9%]">Processing (kg)</th>
                <th className="px-1.5 py-3 text-right w-[8%]">Wastage (kg)</th>
                <th className="px-1.5 py-3 text-right w-[9%]">Closing (kg)</th>
                <th className="px-2.5 py-3 text-right w-[10%]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/[0.06] bg-white/35">
              {visibleDcms.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      title="No assigned DCMs match your filters"
                      description="Clear your search or filter selections to view assigned centres."
                      compact
                    />
                  </td>
                </tr>
              ) : (
                visibleDcms.map((dcm) => {
                  const dRows = entriesByDcm.get(dcm.id) || [];
                  const previewOpen = getDcmPreviewOpening(dcm);

                  if (dRows.length === 0) {
                    return (
                      <tr key={dcm.id} className="bg-slate-50/40 hover:bg-slate-50">
                        <td className="px-3.5 py-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="font-semibold text-slate-800">{dcm.name}</p>
                              <p className="text-[10px] text-slate-500">
                                {fcMap.get(dcm.fcId)?.name} · {dcm.cluster || dcm.id}
                              </p>
                            </div>
                            <StatusBadge status="Pending" size="xs" />
                          </div>
                        </td>
                        <td colSpan={2} className="px-2.5 py-3 text-[11px] italic text-slate-400">
                          No entries added for {formatDate(selectedDate)}
                        </td>
                        <td className="px-2.5 py-3 text-right tabular-nums text-slate-500">
                          {previewOpen ? (
                            <span title={previewOpen.fromDate ? `Last closing on ${previewOpen.fromDate}` : 'Initial opening balance'}>
                              {formatNumber(previewOpen.openingStock)}
                            </span>
                          ) : (
                            '0'
                          )}
                        </td>
                        <td colSpan={4} className="px-2.5 py-3 text-center text-[11px] text-slate-400">
                          {isLocked ? '—' : 'Click "+ RM" or "+ SFG" to start entry'}
                        </td>
                        <td className="px-3 py-3 text-right">
                          {!isLocked && (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => addRowForDcm(dcm.id, 'RM')}
                                className="whitespace-nowrap rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-400/40 backdrop-blur-sm hover:bg-emerald-500/25"
                              >
                                + RM
                              </button>
                              <button
                                type="button"
                                onClick={() => addRowForDcm(dcm.id, 'SFG')}
                                className="whitespace-nowrap rounded-full bg-violet-500/15 px-2.5 py-1 text-[11px] font-bold text-violet-800 ring-1 ring-violet-400/40 backdrop-blur-sm hover:bg-violet-500/25"
                              >
                                + SFG
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  }

                  return dRows.map((row, idx) => {
                    const pool = row.materialType === 'SFG' ? activeSfg : activeRm;
                    const validation = entryValidations.get(row.id) || { valid: true, errors: [] };
                    const meta = row._openingMeta;
                    const isFirst = idx === 0;

                    return (
                      <React.Fragment key={row.id}>
                        <tr
                          className={`${
                            !validation.valid
                              ? 'bg-rose-50/70'
                              : row.materialType === 'SFG'
                                ? 'bg-violet-50/25'
                                : 'bg-white'
                          } hover:bg-slate-50/70`}
                        >
                          <td className="px-3.5 py-2.5 align-top">
                            {isFirst ? (
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-semibold text-slate-900">{dcm.name}</p>
                                  <p className="text-[10px] text-slate-500">
                                    {fcMap.get(dcm.fcId)?.name} · {dRows.length} row{dRows.length > 1 ? 's' : ''}
                                  </p>
                                </div>
                                <StatusBadge
                                  status={isLocked ? 'Submitted' : 'Saved'}
                                  label={isLocked ? 'Locked' : 'Saved'}
                                  size="xs"
                                />
                              </div>
                            ) : (
                              <div className="pl-4 text-[11px] font-medium text-slate-400">
                                ↳ Additional commodity
                                {row.isSeparateTx && (
                                  <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                    Sep Tx
                                  </span>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="px-2 py-2.5 align-top">
                            <select
                              disabled={isLocked}
                              value={row.materialType}
                              onChange={(e) => updateRowField(row.id, 'materialType', e.target.value)}
                              className={`w-full rounded-lg border px-2 py-1.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/25 disabled:bg-slate-100 disabled:text-slate-500 ${
                                row.materialType === 'SFG'
                                  ? 'border-violet-200 bg-violet-50 text-violet-800'
                                  : 'border-blue-200 bg-blue-50 text-blue-800'
                              }`}
                            >
                              <option value="RM">RM</option>
                              <option value="SFG">SFG</option>
                            </select>
                          </td>

                          <td className="px-2 py-2.5 align-top">
                            <select
                              disabled={isLocked}
                              value={row.commodityId}
                              onChange={(e) => updateRowField(row.id, 'commodityId', e.target.value)}
                              className="erp-input px-2 py-1.5 text-xs"
                            >
                              {pool.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="px-2 py-2.5 text-right align-top">
                            <div className="rounded-lg border border-slate-200 bg-slate-100/90 px-2.5 py-1.5 text-right font-bold text-slate-700 tabular-nums">
                              {formatNumber(row.openingStock)}
                            </div>
                            {meta && (
                              <p
                                className={`mt-0.5 text-[10px] ${
                                  meta.sourceStatus === 'Draft' ? 'text-amber-600' : 'text-slate-400'
                                }`}
                              >
                                {meta.fromDate
                                  ? `from ${formatDate(meta.fromDate).slice(0, 6)}${meta.sourceStatus === 'Draft' ? ' (draft)' : ''}`
                                  : 'initial'}
                              </p>
                            )}
                          </td>

                          <td className="px-2 py-2.5 align-top">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              disabled={isLocked}
                              value={row.inward}
                              onChange={(e) => updateRowField(row.id, 'inward', e.target.value)}
                              placeholder="0"
                              className="erp-input px-2 py-1.5 text-right text-xs tabular-nums"
                            />
                          </td>

                          <td className="px-2 py-2.5 align-top">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              disabled={isLocked}
                              value={row.processing}
                              onChange={(e) => updateRowField(row.id, 'processing', e.target.value)}
                              placeholder="0"
                              className="erp-input px-2 py-1.5 text-right text-xs tabular-nums"
                            />
                          </td>

                          <td className="px-2 py-2.5 align-top">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              disabled={isLocked}
                              value={row.wastage}
                              onChange={(e) => updateRowField(row.id, 'wastage', e.target.value)}
                              placeholder="0"
                              className="erp-input px-2 py-1.5 text-right text-xs tabular-nums"
                            />
                          </td>

                          <td className="px-2 py-2.5 text-right align-top">
                            <div
                              className={`rounded-lg border px-2.5 py-1.5 text-right font-bold tabular-nums ${
                                row.closingStock < -0.001
                                  ? 'border-rose-300 bg-rose-100 text-rose-700'
                                  : 'border-emerald-200/80 bg-emerald-50/70 text-emerald-800'
                              }`}
                            >
                              {formatNumber(row.closingStock)}
                            </div>
                          </td>

                          <td className="px-3 py-2.5 text-right align-top">
                            {!isLocked && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => addRowForDcm(dcm.id, 'RM')}
                                  title="Add RM commodity"
                                  className="rounded-lg p-1 text-blue-600 hover:bg-blue-50"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => addRowForDcm(dcm.id, 'SFG')}
                                  title="Add SFG dispatch / stock"
                                  className="rounded-lg bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-700 hover:bg-violet-100"
                                >
                                  SFG
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeRow(row.id)}
                                  title="Remove row"
                                  className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>

                        {/* Dedicated SFG Dispatch Fields Row (strictly independent of RM!) */}
                        {row.materialType === 'SFG' && (
                          <tr className="bg-violet-50/40">
                            <td colSpan={3} className="py-2 pl-8 pr-3 text-[11px] font-semibold text-violet-800">
                              SFG Dispatch Details (Independent of RM stock calculation)
                            </td>
                            <td colSpan={2} className="px-2 py-2">
                              <div className="flex items-center gap-2">
                                <label className="whitespace-nowrap text-[10px] font-semibold uppercase text-violet-700">
                                  Dispatch (kg)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  disabled={isLocked}
                                  value={row.sfgDispatchKg}
                                  onChange={(e) => updateRowField(row.id, 'sfgDispatchKg', e.target.value)}
                                  placeholder="0"
                                  className="erp-input border-violet-200 bg-white px-2 py-1 text-right text-xs tabular-nums"
                                />
                              </div>
                            </td>
                            <td colSpan={2} className="px-2 py-2">
                              <div className="flex items-center gap-2">
                                <label className="whitespace-nowrap text-[10px] font-semibold uppercase text-violet-700">
                                  Dispatch (Bags)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  disabled={isLocked}
                                  value={row.sfgDispatchBags}
                                  onChange={(e) => updateRowField(row.id, 'sfgDispatchBags', e.target.value)}
                                  placeholder="0"
                                  className="erp-input border-violet-200 bg-white px-2 py-1 text-right text-xs tabular-nums"
                                />
                              </div>
                            </td>
                            <td colSpan={2} className="px-3 py-2 text-[10px] text-violet-600">
                              Recorded under {pool.find((c) => c.id === row.commodityId)?.name}
                            </td>
                          </tr>
                        )}

                        {!validation.valid && (
                          <tr className="bg-rose-50">
                            <td colSpan={9} className="px-4 py-1.5 text-[11px] font-semibold text-rose-700">
                              <span className="inline-flex items-center gap-1.5">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                {validation.errors.join(' ')}
                              </span>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  });
                })
              )}
            </tbody>
            {/* Separated Daily Totals Footer */}
            <tfoot className="border-t border-white/80 bg-white/55 text-xs font-bold text-slate-900 backdrop-blur-md">
              <tr>
                <td colSpan={3} className="px-3.5 py-2.5">
                  Daily RM Totals ({dailyTotals.rmCount} RM row{dailyTotals.rmCount === 1 ? '' : 's'})
                </td>
                <td className="px-2.5 py-2.5 text-right tabular-nums">{formatNumber(dailyTotals.rmOpening)}</td>
                <td className="px-2.5 py-2.5 text-right tabular-nums text-emerald-700">{formatNumber(dailyTotals.rmInward)}</td>
                <td className="px-2.5 py-2.5 text-right tabular-nums text-blue-700">{formatNumber(dailyTotals.rmProcessing)}</td>
                <td className="px-2.5 py-2.5 text-right tabular-nums text-rose-700">{formatNumber(dailyTotals.rmWastage)}</td>
                <td className="px-2.5 py-2.5 text-right tabular-nums">{formatNumber(dailyTotals.rmClosing)}</td>
                <td className="px-3 py-2.5 text-right text-[10px] font-medium text-slate-500">kg</td>
              </tr>
              <tr className="border-t border-slate-200 bg-violet-50/90 text-violet-950">
                <td colSpan={3} className="px-3.5 py-2.5">
                  Daily SFG Dispatch Totals ({dailyTotals.sfgCount} SFG row{dailyTotals.sfgCount === 1 ? '' : 's'})
                </td>
                <td className="px-2.5 py-2.5 text-right tabular-nums">{formatNumber(dailyTotals.sfgOpening)}</td>
                <td className="px-2.5 py-2.5 text-right tabular-nums">{formatNumber(dailyTotals.sfgInward)}</td>
                <td className="px-2.5 py-2.5 text-right tabular-nums">{formatNumber(dailyTotals.sfgProcessing)}</td>
                <td className="px-2.5 py-2.5 text-right tabular-nums">{formatNumber(dailyTotals.sfgWastage)}</td>
                <td className="px-2.5 py-2.5 text-right tabular-nums">{formatNumber(dailyTotals.sfgClosing)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap text-[11px] text-violet-800">
                  {formatNumber(dailyTotals.sfgDispatchKg)} kg · {formatBags(dailyTotals.sfgDispatchBags)} bags
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ---------------- MOBILE EXPANDABLE CARDS ---------------- */}
      <div className="space-y-3 md:hidden">
        {visibleDcms.map((dcm) => {
          const dRows = entriesByDcm.get(dcm.id) || [];
          const expanded = expandedCards.has(dcm.id);
          const hasErr = dRows.some((r) => !entryValidations.get(r.id)?.valid);

          return (
            <div
              key={dcm.id}
              className={`erp-card overflow-hidden ${hasErr ? 'border-rose-300' : ''}`}
            >
              <button
                type="button"
                onClick={() => toggleCard(dcm.id)}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-sm font-bold text-slate-900">{dcm.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {fcMap.get(dcm.fcId)?.name} · {dRows.length} entry row{dRows.length === 1 ? '' : 's'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    status={hasErr ? 'Pending' : dRows.length > 0 ? (isLocked ? 'Submitted' : 'Saved') : 'Pending'}
                    label={hasErr ? 'Error' : dRows.length > 0 ? (isLocked ? 'Locked' : 'Saved') : 'Pending'}
                    size="xs"
                  />
                  {expanded ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                </div>
              </button>

              {expanded && (
                <div className="space-y-3 border-t border-slate-100 bg-slate-50/60 p-4">
                  {dRows.map((row) => {
                    const pool = row.materialType === 'SFG' ? activeSfg : activeRm;
                    const validation = entryValidations.get(row.id) || { valid: true, errors: [] };
                    return (
                      <div key={row.id} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-1">
                            <select
                              disabled={isLocked}
                              value={row.materialType}
                              onChange={(e) => updateRowField(row.id, 'materialType', e.target.value)}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold"
                            >
                              <option value="RM">RM</option>
                              <option value="SFG">SFG</option>
                            </select>
                            <select
                              disabled={isLocked}
                              value={row.commodityId}
                              onChange={(e) => updateRowField(row.id, 'commodityId', e.target.value)}
                              className="erp-input flex-1 py-1 text-xs"
                            >
                              {pool.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                          </div>
                          {!isLocked && (
                            <button type="button" onClick={() => removeRow(row.id)} className="p-1 text-rose-500">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                          <div>
                            <label className="text-[10px] font-semibold uppercase text-slate-500">Opening (Auto)</label>
                            <div className="mt-1 rounded-lg bg-slate-100 px-2.5 py-1.5 font-bold tabular-nums">{formatNumber(row.openingStock)} kg</div>
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold uppercase text-slate-500">Closing (Auto)</label>
                            <div className={`mt-1 rounded-lg px-2.5 py-1.5 font-bold tabular-nums ${row.closingStock < -0.001 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
                              {formatNumber(row.closingStock)} kg
                            </div>
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold uppercase text-slate-500">Inward (kg)</label>
                            <input type="number" min="0" step="any" disabled={isLocked} value={row.inward} onChange={(e) => updateRowField(row.id, 'inward', e.target.value)} className="erp-input mt-1 py-1.5 text-xs" />
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold uppercase text-slate-500">Processing (kg)</label>
                            <input type="number" min="0" step="any" disabled={isLocked} value={row.processing} onChange={(e) => updateRowField(row.id, 'processing', e.target.value)} className="erp-input mt-1 py-1.5 text-xs" />
                          </div>
                          <div className="col-span-2">
                            <label className="text-[10px] font-semibold uppercase text-slate-500">Wastage (kg)</label>
                            <input type="number" min="0" step="any" disabled={isLocked} value={row.wastage} onChange={(e) => updateRowField(row.id, 'wastage', e.target.value)} className="erp-input mt-1 py-1.5 text-xs" />
                          </div>
                        </div>

                        {row.materialType === 'SFG' && (
                          <div className="grid grid-cols-2 gap-2.5 rounded-lg border border-violet-200 bg-violet-50 p-2.5 text-xs">
                            <div>
                              <label className="text-[10px] font-semibold uppercase text-violet-700">SFG Dispatch (kg)</label>
                              <input type="number" min="0" step="any" disabled={isLocked} value={row.sfgDispatchKg} onChange={(e) => updateRowField(row.id, 'sfgDispatchKg', e.target.value)} className="erp-input mt-1 bg-white py-1 text-xs" />
                            </div>
                            <div>
                              <label className="text-[10px] font-semibold uppercase text-violet-700">SFG Bags</label>
                              <input type="number" min="0" step="1" disabled={isLocked} value={row.sfgDispatchBags} onChange={(e) => updateRowField(row.id, 'sfgDispatchBags', e.target.value)} className="erp-input mt-1 bg-white py-1 text-xs" />
                            </div>
                          </div>
                        )}

                        {!validation.valid && (
                          <p className="text-[11px] font-semibold text-rose-600">{validation.errors.join(' ')}</p>
                        )}
                      </div>
                    );
                  })}

                  {!isLocked && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => addRowForDcm(dcm.id, 'RM')} className="erp-btn-secondary flex-1 py-1.5 text-xs text-blue-700">
                        + Add RM
                      </button>
                      <button type="button" onClick={() => addRowForDcm(dcm.id, 'SFG')} className="erp-btn-secondary flex-1 py-1.5 text-xs text-violet-700">
                        + Add SFG
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Mobile Daily Totals Summary Card */}
        <div className="erp-card p-4 text-xs space-y-2">
          <p className="font-bold text-slate-900">Daily Totals ({formatDate(selectedDate)})</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-slate-50 p-2">RM Inward: <strong>{formatKg(dailyTotals.rmInward)}</strong></div>
            <div className="rounded-lg bg-slate-50 p-2">Processing: <strong>{formatKg(dailyTotals.rmProcessing)}</strong></div>
            <div className="rounded-lg bg-slate-50 p-2">Wastage: <strong>{formatKg(dailyTotals.rmWastage)}</strong></div>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-800">RM Closing: <strong>{formatKg(dailyTotals.rmClosing)}</strong></div>
            <div className="col-span-2 rounded-lg bg-violet-50 p-2 text-violet-800">
              SFG Dispatch: <strong>{formatKg(dailyTotals.sfgDispatchKg)} ({formatBags(dailyTotals.sfgDispatchBags)} bags)</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Remarks / Notes Box */}
      <div className="erp-card p-4">
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
          Daily Shift Remarks (Optional)
        </label>
        <textarea
          rows={2}
          disabled={isLocked}
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setIsDirty(true);
          }}
          placeholder="Add any operational notes, dispatch vehicle details, or quality remarks..."
          className="erp-input resize-none text-xs"
        />
      </div>

      {/* Duplicate DCM/Commodity Confirmation Prompt */}
      <ConfirmDialog
        open={Boolean(dupPrompt)}
        onClose={() => setDupPrompt(null)}
        onConfirm={() => dupPrompt?.onConfirm?.()}
        title="Duplicate Commodity Entry Detected"
        variant="warning"
        confirmLabel="Add Separate Transaction"
        cancelLabel="Cancel"
        description={
          dupPrompt
            ? `${dupPrompt.dcmName} already has a ${dupPrompt.materialType} entry for "${dupPrompt.commName}" on ${formatDate(selectedDate)}. To prevent accidental double-counting, do you want to add this intentionally as a separate aggregated transaction?`
            : ''
        }
      />

      {/* Final Submission Confirmation & Review Modal */}
      <Modal
        open={reviewOpen}
        onClose={isSubmittingReport ? undefined : () => setReviewOpen(false)}
        size="lg"
        title="Confirm Final Daily Report Submission"
        subtitle={`Please review totals for ${formatDate(selectedDate)} carefully before locking.`}
        footer={
          <>
            <button type="button" disabled={isSubmittingReport} onClick={() => setReviewOpen(false)} className="erp-btn-secondary">
              Go Back &amp; Edit
            </button>
            <button type="button" disabled={isSubmittingReport} onClick={handleConfirmFinalSubmit} className="erp-btn-primary">
              {isSubmittingReport ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {isSubmittingReport ? 'Submitting & Locking...' : 'Confirm & Lock Report'}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {pendingDcmCount > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Incomplete Assigned DCMs Warning</p>
                <p className="mt-0.5">
                  {pendingDcmCount} of your {assignedDcms.length} assigned DCMs have no entries for {formatDate(selectedDate)}. Submitting now will lock the report as-is.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { label: 'DCMs Entered', value: `${completedDcmCount} / ${assignedDcms.length}` },
              { label: 'RM Inward', value: formatKg(dailyTotals.rmInward) },
              { label: 'RM Processing', value: formatKg(dailyTotals.rmProcessing) },
              { label: 'RM Wastage', value: formatKg(dailyTotals.rmWastage) },
              { label: 'RM Closing Stock', value: formatKg(dailyTotals.rmClosing) },
              { label: 'SFG Dispatch', value: `${formatKg(dailyTotals.sfgDispatchKg)} (${formatBags(dailyTotals.sfgDispatchBags)} bags)` },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] font-semibold uppercase text-slate-500">{k.label}</p>
                <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">{k.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-rose-200/70 bg-rose-50/70 p-3.5 text-rose-900">
            <p className="font-bold">Irreversible FE-Side Lock</p>
            <p className="mt-0.5">
              Once confirmed, you will NOT be able to edit, delete, or resubmit entries for{' '}
              <strong>{formatDate(selectedDate)}</strong>. Only an Administrator can unlock this report with a documented reason.
            </p>
          </div>
        </div>
      </Modal>

      {/* View Locked Submission Modal */}
      <SubmissionReviewModal
        open={viewLockedOpen}
        onClose={() => setViewLockedOpen(false)}
        submission={submission}
        isAdmin={false}
      />

      {/* Quick Add DCM Modal (directly from Daily Entry!) */}
      <AddDcmModal
        open={addDcmOpen}
        onClose={() => setAddDcmOpen(false)}
        onSubmit={handleAddDcmInline}
        isAdmin={false}
        currentFe={currentFe}
        dcms={dcms}
        fcs={fcs}
        rmCommodities={rmCommodities}
      />
    </div>
  );
}
