import { calculateClosingStock, roundQty, summarizeEntries, toNum } from '../utils/calculations';

export function makeStreamKey(dcmId, materialType, commodityId) {
  return `${dcmId}|${materialType}|${commodityId}`;
}

export function makeLedgerKey(dcmId, materialType, commodityId, date) {
  return `${dcmId}|${materialType}|${commodityId}|${date}`;
}

/**
 * Returns the initial Admin-configured opening balance for a DCM + commodity.
 */
export function getInitialOpeningBalance(dcm, materialType, commodityId) {
  if (!dcm) return 0;
  if (materialType === 'SFG') {
    return roundQty(toNum(dcm.initialSfgOpeningBalances?.[commodityId]));
  }
  return roundQty(toNum(dcm.initialOpeningBalances?.[commodityId]));
}

/**
 * Collects effective daily transaction lists from submissions and drafts.
 * Precedence for a given (feId, date):
 *  - If a locked/submitted report exists (Submitted / Resubmitted), use its entries.
 *  - Otherwise (Unlocked or no submission yet), use the FE's draft entries if `includeDrafts` is true.
 */
export function collectEffectiveEntries({ submissions = [], drafts = [], includeDrafts = true }) {
  const lockedFeDates = new Set();
  const buckets = new Map(); // ledgerKey -> { meta, entries: [] }

  for (const sub of submissions) {
    if (!sub || !sub.feId || !sub.date) continue;
    const isEffectiveSubmission = sub.status === 'Submitted' || sub.status === 'Resubmitted';
    if (!isEffectiveSubmission) continue;

    lockedFeDates.add(`${sub.feId}|${sub.date}`);
    for (const e of sub.entries || []) {
      const key = makeLedgerKey(e.dcmId, e.materialType, e.commodityId, sub.date);
      if (!buckets.has(key)) {
        buckets.set(key, {
          dcmId: e.dcmId,
          feId: e.feId || sub.feId,
          fcId: e.fcId || '',
          materialType: e.materialType || 'RM',
          commodityId: e.commodityId,
          date: sub.date,
          sourceStatus: sub.status,
          entries: [],
        });
      }
      buckets.get(key).entries.push(e);
    }
  }

  if (includeDrafts) {
    for (const draft of drafts) {
      if (!draft || !draft.feId || !draft.date) continue;
      if (lockedFeDates.has(`${draft.feId}|${draft.date}`)) continue;
      const isUnlockedSub = submissions.some(
        (s) => s.feId === draft.feId && s.date === draft.date && s.status === 'Unlocked'
      );
      const sourceStatus = isUnlockedSub ? 'Unlocked' : 'Draft';

      for (const e of draft.entries || []) {
        if (!e.dcmId || !e.commodityId) continue;
        const key = makeLedgerKey(e.dcmId, e.materialType, e.commodityId, draft.date);
        if (!buckets.has(key)) {
          buckets.set(key, {
            dcmId: e.dcmId,
            feId: e.feId || draft.feId,
            fcId: e.fcId || '',
            materialType: e.materialType || 'RM',
            commodityId: e.commodityId,
            date: draft.date,
            sourceStatus,
            entries: [],
          });
        }
        buckets.get(key).entries.push(e);
      }
    }
  }

  return buckets;
}

/**
 * Rebuilds the entire deterministic Stock Ledger across all DCMs, material types (RM / SFG),
 * commodities, and dates.
 *
 * Guarantees:
 *  - Separate ledger per (DCM, RM/SFG, Commodity)
 *  - Previous valid day's closing stock ALWAYS becomes the next day's opening stock
 *  - If no previous stock exists, uses Admin-configured initial opening balance (default 0)
 *  - Multiple transactions for the same (DCM, Date, RM/SFG, Commodity) are aggregated cleanly
 *  - Closing Stock = (Opening Stock + Inward) - (Processing + Wastage)
 *  - SFG Dispatch (kg & Bags) is stored ONLY on SFG records and NEVER affects RM stock
 */
export function recalculateStockLedger({
  dcms = [],
  submissions = [],
  drafts = [],
  includeDrafts = true,
}) {
  const dcmMap = new Map(dcms.map((d) => [d.id, d]));
  const buckets = collectEffectiveEntries({ submissions, drafts, includeDrafts });

  // Group aggregated daily rows by stream: dcmId|materialType|commodityId
  const streams = new Map();
  for (const [ledgerKey, bucket] of buckets.entries()) {
    let inward = 0;
    let processing = 0;
    let wastage = 0;
    let sfgDispatchKg = 0;
    let sfgDispatchBags = 0;

    for (const e of bucket.entries) {
      inward += toNum(e.inward);
      processing += toNum(e.processing);
      wastage += toNum(e.wastage);
      if (bucket.materialType === 'SFG') {
        sfgDispatchKg += toNum(e.sfgDispatchKg);
        sfgDispatchBags += toNum(e.sfgDispatchBags);
      }
    }

    const row = {
      key: ledgerKey,
      streamKey: makeStreamKey(bucket.dcmId, bucket.materialType, bucket.commodityId),
      dcmId: bucket.dcmId,
      feId: bucket.feId || dcmMap.get(bucket.dcmId)?.feId || '',
      fcId: bucket.fcId || dcmMap.get(bucket.dcmId)?.fcId || '',
      materialType: bucket.materialType,
      commodityId: bucket.commodityId,
      date: bucket.date,
      openingStock: 0,
      inward: roundQty(inward),
      processing: roundQty(processing),
      wastage: roundQty(wastage),
      closingStock: 0,
      sfgDispatchKg: bucket.materialType === 'SFG' ? roundQty(sfgDispatchKg) : 0,
      sfgDispatchBags: bucket.materialType === 'SFG' ? Math.round(sfgDispatchBags) : 0,
      sourceStatus: bucket.sourceStatus,
      txCount: bucket.entries.length,
    };

    if (!streams.has(row.streamKey)) streams.set(row.streamKey, []);
    streams.get(row.streamKey).push(row);
  }

  const ledgerRows = [];
  const ledgerByKey = new Map();
  const streamIndex = new Map();

  for (const [sKey, rows] of streams.entries()) {
    rows.sort((a, b) => a.date.localeCompare(b.date));
    const sample = rows[0];
    const dcm = dcmMap.get(sample.dcmId);
    let runningOpening = getInitialOpeningBalance(dcm, sample.materialType, sample.commodityId);

    for (const row of rows) {
      row.openingStock = roundQty(runningOpening);
      row.closingStock = calculateClosingStock(
        row.openingStock,
        row.inward,
        row.processing,
        row.wastage
      );
      runningOpening = row.closingStock;
      ledgerRows.push(row);
      ledgerByKey.set(row.key, row);
    }
    streamIndex.set(sKey, rows);
  }

  ledgerRows.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    if (a.dcmId !== b.dcmId) return a.dcmId.localeCompare(b.dcmId);
    if (a.materialType !== b.materialType) return a.materialType.localeCompare(b.materialType);
    return a.commodityId.localeCompare(b.commodityId);
  });

  return { ledgerRows, ledgerByKey, streamIndex };
}

/**
 * Returns the opening stock for a specific (DCM, RM/SFG, Commodity) on `targetDate`,
 * strictly carried forward from the most recent prior recorded date (< targetDate),
 * or falling back to Admin-configured initial opening balance (default 0).
 */
export function getOpeningStockForDate({
  streamIndex,
  dcm,
  dcmId,
  materialType,
  commodityId,
  targetDate,
}) {
  const sKey = makeStreamKey(dcmId, materialType, commodityId);
  const rows = streamIndex?.get(sKey) || [];
  let prevRow = null;
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    if (rows[i].date < targetDate) {
      prevRow = rows[i];
      break;
    }
  }
  if (prevRow) {
    return {
      openingStock: roundQty(prevRow.closingStock),
      fromDate: prevRow.date,
      sourceStatus: prevRow.sourceStatus,
      isInitial: false,
    };
  }
  return {
    openingStock: getInitialOpeningBalance(dcm, materialType, commodityId),
    fromDate: null,
    sourceStatus: 'Initial Balance',
    isInitial: true,
  };
}

/**
 * Given a list of entry objects belonging to ONE (feId, date) (e.g. a draft being edited),
 * computes accurate sequential opening/closing stock across multiple transactions of the
 * same (dcmId, materialType, commodityId) on the same date!
 */
export function computeEntryStocksForDate({
  entries = [],
  date,
  streamIndex,
  dcmMap,
  otherSameDateEntries = [],
}) {
  // Compute baseline opening per stream from strictly earlier dates
  const runningByStream = new Map();
  const baseSourceByStream = new Map();

  const ensureBaseline = (dcmId, materialType, commodityId) => {
    const sKey = makeStreamKey(dcmId, materialType, commodityId);
    if (!runningByStream.has(sKey)) {
      const info = getOpeningStockForDate({
        streamIndex,
        dcm: dcmMap.get(dcmId),
        dcmId,
        materialType,
        commodityId,
        targetDate: date,
      });
      runningByStream.set(sKey, info.openingStock);
      baseSourceByStream.set(sKey, info);
    }
    return sKey;
  };

  // Account for any already-submitted entries by other FEs on the exact same date & stream (rare edge case)
  for (const oe of otherSameDateEntries) {
    if (!oe.dcmId || !oe.commodityId) continue;
    const sKey = ensureBaseline(oe.dcmId, oe.materialType, oe.commodityId);
    const curOpen = runningByStream.get(sKey);
    const nextClose = calculateClosingStock(curOpen, oe.inward, oe.processing, oe.wastage);
    runningByStream.set(sKey, nextClose);
  }

  return entries.map((entry) => {
    if (!entry.dcmId || !entry.commodityId) return entry;
    const sKey = ensureBaseline(entry.dcmId, entry.materialType, entry.commodityId);
    const open = roundQty(runningByStream.get(sKey));
    const close = calculateClosingStock(open, entry.inward, entry.processing, entry.wastage);
    runningByStream.set(sKey, close);
    return {
      ...entry,
      openingStock: open,
      closingStock: close,
      _openingMeta: baseSourceByStream.get(sKey),
    };
  });
}

/**
 * Re-applies calculated opening/closing stock values across all submissions and drafts
 * after an authorized historical correction or initial opening balance change.
 */
export function recalculateAllSubmissionsAndDrafts({ dcms = [], submissions = [], drafts = [] }) {
  const dcmMap = new Map(dcms.map((d) => [d.id, d]));
  // Compute submitted-only ledger first, then combined ledger for drafts
  const { ledgerByKey } = recalculateStockLedger({
    dcms,
    submissions,
    drafts,
    includeDrafts: true,
  });

  // Sort submissions chronologically so intra-day multi-tx carry cleanly
  const sortedSubs = [...submissions].sort((a, b) => a.date.localeCompare(b.date));
  const updatedSubs = sortedSubs.map((sub) => {
    const seenStreamOpening = new Map();
    const updatedEntries = (sub.entries || []).map((e) => {
      const lKey = makeLedgerKey(e.dcmId, e.materialType, e.commodityId, sub.date);
      const lRow = ledgerByKey.get(lKey);
      let open = lRow ? lRow.openingStock : getInitialOpeningBalance(dcmMap.get(e.dcmId), e.materialType, e.commodityId);
      const sKey = `${sub.date}|${makeStreamKey(e.dcmId, e.materialType, e.commodityId)}`;
      if (seenStreamOpening.has(sKey)) {
        open = seenStreamOpening.get(sKey);
      }
      const close = calculateClosingStock(open, e.inward, e.processing, e.wastage);
      seenStreamOpening.set(sKey, close);
      return {
        ...e,
        openingStock: roundQty(open),
        closingStock: roundQty(close),
      };
    });
    return {
      ...sub,
      entries: updatedEntries,
      summary: summarizeEntries(updatedEntries),
    };
  });

  const updatedDrafts = drafts.map((draft) => {
    const seenStreamOpening = new Map();
    const updatedEntries = (draft.entries || []).map((e) => {
      if (!e.dcmId || !e.commodityId) return e;
      const lKey = makeLedgerKey(e.dcmId, e.materialType, e.commodityId, draft.date);
      const lRow = ledgerByKey.get(lKey);
      let open = lRow ? lRow.openingStock : getInitialOpeningBalance(dcmMap.get(e.dcmId), e.materialType, e.commodityId);
      const sKey = `${draft.date}|${makeStreamKey(e.dcmId, e.materialType, e.commodityId)}`;
      if (seenStreamOpening.has(sKey)) {
        open = seenStreamOpening.get(sKey);
      }
      const close = calculateClosingStock(open, e.inward, e.processing, e.wastage);
      seenStreamOpening.set(sKey, close);
      return {
        ...e,
        openingStock: roundQty(open),
        closingStock: roundQty(close),
      };
    });
    return {
      ...draft,
      entries: updatedEntries,
    };
  });

  const finalLedger = recalculateStockLedger({
    dcms,
    submissions: updatedSubs,
    drafts: updatedDrafts,
    includeDrafts: true,
  });

  return {
    submissions: updatedSubs,
    drafts: updatedDrafts,
    ledgerRows: finalLedger.ledgerRows,
    ledgerByKey: finalLedger.ledgerByKey,
    streamIndex: finalLedger.streamIndex,
  };
}

/**
 * Returns the latest closing balance as of `asOfDate` (inclusive) for every (DCM, materialType, commodity).
 */
export function getLatestBalances({
  dcms = [],
  rmCommodities = [],
  sfgCommodities = [],
  streamIndex,
  asOfDate,
  materialTypeFilter = 'ALL',
}) {
  const results = [];
  const streamsToInspect = [];
  if (materialTypeFilter === 'ALL' || materialTypeFilter === 'RM') {
    for (const c of rmCommodities) streamsToInspect.push({ materialType: 'RM', commodity: c });
  }
  if (materialTypeFilter === 'ALL' || materialTypeFilter === 'SFG') {
    for (const c of sfgCommodities) streamsToInspect.push({ materialType: 'SFG', commodity: c });
  }

  for (const dcm of dcms) {
    for (const { materialType, commodity } of streamsToInspect) {
      const sKey = makeStreamKey(dcm.id, materialType, commodity.id);
      const rows = streamIndex?.get(sKey) || [];
      let latest = null;
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        if (!asOfDate || rows[i].date <= asOfDate) {
          latest = rows[i];
          break;
        }
      }
      const initialBal = getInitialOpeningBalance(dcm, materialType, commodity.id);
      if (latest || initialBal > 0 || (materialType === 'RM' && commodity.id === 'RM001')) {
        results.push({
          key: sKey,
          dcmId: dcm.id,
          dcmName: dcm.name,
          fcId: dcm.fcId,
          feId: dcm.feId,
          materialType,
          commodityId: commodity.id,
          commodityName: commodity.name,
          initialOpeningBalance: initialBal,
          lastActivityDate: latest?.date || null,
          lastSourceStatus: latest?.sourceStatus || 'Initial Balance',
          currentClosingStock: latest ? latest.closingStock : initialBal,
          lastInward: latest ? latest.inward : 0,
          lastProcessing: latest ? latest.processing : 0,
          lastWastage: latest ? latest.wastage : 0,
          totalSfgDispatchKg: rows
            .filter((r) => !asOfDate || r.date <= asOfDate)
            .reduce((acc, r) => acc + toNum(r.sfgDispatchKg), 0),
        });
      }
    }
  }
  return results;
}
