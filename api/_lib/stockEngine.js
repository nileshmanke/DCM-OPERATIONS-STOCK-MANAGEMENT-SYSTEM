import { DailyDraft, DailySubmission, Dcm, StockLedger } from './models.js';

export function toNum(v) {
  if (v === '' || v === null || v === undefined) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function roundQty(v) {
  const n = toNum(v);
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calcClosing(opening, inward, processing, wastage) {
  return roundQty((toNum(opening) + toNum(inward)) - (toNum(processing) + toNum(wastage)));
}

export function summarizeEntries(entries = []) {
  const dcmSet = new Set();
  const activeDcmSet = new Set();
  let rmOpening = 0, rmInward = 0, rmProcessing = 0, rmWastage = 0, rmClosing = 0, rmCount = 0;
  let sfgOpening = 0, sfgInward = 0, sfgProcessing = 0, sfgWastage = 0, sfgClosing = 0;
  let sfgDispatchKg = 0, sfgDispatchBags = 0, sfgCount = 0;

  for (const row of entries) {
    if (!row) continue;
    if (row.dcmId) dcmSet.add(row.dcmId);
    const active =
      toNum(row.inward) > 0 ||
      toNum(row.processing) > 0 ||
      toNum(row.wastage) > 0 ||
      toNum(row.sfgDispatchKg) > 0 ||
      toNum(row.sfgDispatchBags) > 0;
    if (active && row.dcmId) activeDcmSet.add(row.dcmId);

    if (row.materialType === 'SFG') {
      sfgCount += 1;
      sfgOpening += toNum(row.openingStock);
      sfgInward += toNum(row.inward);
      sfgProcessing += toNum(row.processing);
      sfgWastage += toNum(row.wastage);
      sfgClosing += toNum(row.closingStock);
      sfgDispatchKg += toNum(row.sfgDispatchKg);
      sfgDispatchBags += toNum(row.sfgDispatchBags);
    } else {
      rmCount += 1;
      rmOpening += toNum(row.openingStock);
      rmInward += toNum(row.inward);
      rmProcessing += toNum(row.processing);
      rmWastage += toNum(row.wastage);
      rmClosing += toNum(row.closingStock);
    }
  }

  return {
    dcmCount: dcmSet.size,
    activeDcmCount: activeDcmSet.size,
    entryCount: entries.length,
    rmCount,
    sfgCount,
    rmOpening: roundQty(rmOpening),
    rmInward: roundQty(rmInward),
    rmProcessing: roundQty(rmProcessing),
    rmWastage: roundQty(rmWastage),
    rmClosing: roundQty(rmClosing),
    sfgOpening: roundQty(sfgOpening),
    sfgInward: roundQty(sfgInward),
    sfgProcessing: roundQty(sfgProcessing),
    sfgWastage: roundQty(sfgWastage),
    sfgClosing: roundQty(sfgClosing),
    sfgDispatchKg: roundQty(sfgDispatchKg),
    sfgDispatchBags: Math.round(sfgDispatchBags),
  };
}

function getInitOpening(dcm, materialType, commodityId) {
  if (!dcm) return 0;
  const bag = materialType === 'SFG' ? dcm.initialSfgOpeningBalances : dcm.initialOpeningBalances;
  return roundQty(toNum(bag?.[commodityId]));
}

export function computeLedgerFromMemory({ dcms = [], submissions = [], drafts = [] }) {
  const dcmMap = new Map(dcms.map((d) => [d.id, d]));
  const lockedFeDates = new Set();
  const buckets = new Map();

  for (const sub of submissions) {
    if (!sub || !sub.feId || !sub.date) continue;
    if (sub.status !== 'Submitted' && sub.status !== 'Resubmitted') continue;
    lockedFeDates.add(`${sub.feId}|${sub.date}`);
    for (const e of sub.entries || []) {
      if (!e.dcmId || !e.commodityId) continue;
      const key = `${e.dcmId}|${e.materialType || 'RM'}|${e.commodityId}|${sub.date}`;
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

  for (const draft of drafts) {
    if (!draft || !draft.feId || !draft.date) continue;
    if (lockedFeDates.has(`${draft.feId}|${draft.date}`)) continue;
    const isUnlocked = submissions.some(
      (s) => s.feId === draft.feId && s.date === draft.date && s.status === 'Unlocked'
    );
    for (const e of draft.entries || []) {
      if (!e.dcmId || !e.commodityId) continue;
      const key = `${e.dcmId}|${e.materialType || 'RM'}|${e.commodityId}|${draft.date}`;
      if (!buckets.has(key)) {
        buckets.set(key, {
          dcmId: e.dcmId,
          feId: e.feId || draft.feId,
          fcId: e.fcId || '',
          materialType: e.materialType || 'RM',
          commodityId: e.commodityId,
          date: draft.date,
          sourceStatus: isUnlocked ? 'Unlocked' : 'Draft',
          entries: [],
        });
      }
      buckets.get(key).entries.push(e);
    }
  }

  const streams = new Map();
  for (const [key, b] of buckets.entries()) {
    let inward = 0, processing = 0, wastage = 0, sfgDispatchKg = 0, sfgDispatchBags = 0;
    for (const e of b.entries) {
      inward += toNum(e.inward);
      processing += toNum(e.processing);
      wastage += toNum(e.wastage);
      if (b.materialType === 'SFG') {
        sfgDispatchKg += toNum(e.sfgDispatchKg);
        sfgDispatchBags += toNum(e.sfgDispatchBags);
      }
    }
    const streamKey = `${b.dcmId}|${b.materialType}|${b.commodityId}`;
    const row = {
      key,
      streamKey,
      dcmId: b.dcmId,
      feId: b.feId || dcmMap.get(b.dcmId)?.feId || '',
      fcId: b.fcId || dcmMap.get(b.dcmId)?.fcId || '',
      materialType: b.materialType,
      commodityId: b.commodityId,
      date: b.date,
      openingStock: 0,
      inward: roundQty(inward),
      processing: roundQty(processing),
      wastage: roundQty(wastage),
      closingStock: 0,
      sfgDispatchKg: b.materialType === 'SFG' ? roundQty(sfgDispatchKg) : 0,
      sfgDispatchBags: b.materialType === 'SFG' ? Math.round(sfgDispatchBags) : 0,
      sourceStatus: b.sourceStatus,
      txCount: b.entries.length,
    };
    if (!streams.has(streamKey)) streams.set(streamKey, []);
    streams.get(streamKey).push(row);
  }

  const ledgerRows = [];
  const ledgerByKey = new Map();

  for (const rows of streams.values()) {
    rows.sort((a, b) => a.date.localeCompare(b.date));
    const sample = rows[0];
    let runningOpen = getInitOpening(dcmMap.get(sample.dcmId), sample.materialType, sample.commodityId);
    for (const row of rows) {
      row.openingStock = roundQty(runningOpen);
      row.closingStock = calcClosing(row.openingStock, row.inward, row.processing, row.wastage);
      runningOpen = row.closingStock;
      ledgerRows.push(row);
      ledgerByKey.set(row.key, row);
    }
  }

  ledgerRows.sort((a, b) => b.date.localeCompare(a.date) || a.dcmId.localeCompare(b.dcmId));
  return { ledgerRows, ledgerByKey };
}

/**
 * Rebuilds the entire materialized stock_ledger collection in MongoDB and syncs
 * openingStock/closingStock back onto submissions & drafts so history always matches.
 */
export async function rebuildAndPersistLedger() {
  const [dcms, submissions, drafts] = await Promise.all([
    Dcm.find().lean(),
    DailySubmission.find().lean(),
    DailyDraft.find().lean(),
  ]);
  const dcmMap = new Map(dcms.map((d) => [d.id, d]));
  const { ledgerRows, ledgerByKey } = computeLedgerFromMemory({ dcms, submissions, drafts });

  // Sync updated opening/closing onto submissions
  const subBulk = [];
  for (const sub of submissions) {
    const seen = new Map();
    let changed = false;
    const nextEntries = (sub.entries || []).map((e) => {
      const mType = e.materialType || 'RM';
      const lKey = `${e.dcmId}|${mType}|${e.commodityId}|${sub.date}`;
      const sKey = `${sub.date}|${e.dcmId}|${mType}|${e.commodityId}`;
      const baseOpen = ledgerByKey.get(lKey)?.openingStock ?? getInitOpening(dcmMap.get(e.dcmId), mType, e.commodityId);
      const open = seen.has(sKey) ? seen.get(sKey) : baseOpen;
      const close = calcClosing(open, e.inward, e.processing, e.wastage);
      seen.set(sKey, close);
      if (e.openingStock !== open || e.closingStock !== close) changed = true;
      return { ...e, openingStock: roundQty(open), closingStock: roundQty(close) };
    });
    if (changed) {
      subBulk.push({
        updateOne: {
          filter: { id: sub.id },
          update: { $set: { entries: nextEntries, summary: summarizeEntries(nextEntries) } },
        },
      });
    }
  }
  if (subBulk.length > 0) await DailySubmission.bulkWrite(subBulk);

  // Sync updated opening/closing onto drafts
  const draftBulk = [];
  for (const draft of drafts) {
    const seen = new Map();
    let changed = false;
    const nextEntries = (draft.entries || []).map((e) => {
      if (!e.dcmId || !e.commodityId) return e;
      const mType = e.materialType || 'RM';
      const lKey = `${e.dcmId}|${mType}|${e.commodityId}|${draft.date}`;
      const sKey = `${draft.date}|${e.dcmId}|${mType}|${e.commodityId}`;
      const baseOpen = ledgerByKey.get(lKey)?.openingStock ?? getInitOpening(dcmMap.get(e.dcmId), mType, e.commodityId);
      const open = seen.has(sKey) ? seen.get(sKey) : baseOpen;
      const close = calcClosing(open, e.inward, e.processing, e.wastage);
      seen.set(sKey, close);
      if (e.openingStock !== open || e.closingStock !== close) changed = true;
      return { ...e, openingStock: roundQty(open), closingStock: roundQty(close) };
    });
    if (changed) {
      draftBulk.push({
        updateOne: {
          filter: { id: draft.id },
          update: { $set: { entries: nextEntries } },
        },
      });
    }
  }
  if (draftBulk.length > 0) await DailyDraft.bulkWrite(draftBulk);

  // Replace stock_ledger via targeted diff (much faster than wiping whole collection!)
  const existingKeys = new Set(ledgerRows.map((r) => r.key));
  const ops = [];
  if (existingKeys.size > 0) {
    ops.push(StockLedger.deleteMany({ key: { $nin: [...existingKeys] } }));
  } else {
    ops.push(StockLedger.deleteMany({}));
  }
  if (ledgerRows.length > 0) {
    ops.push(
      StockLedger.bulkWrite(
        ledgerRows.map((r) => ({
          replaceOne: { filter: { key: r.key }, replacement: r, upsert: true },
        })),
        { ordered: false }
      )
    );
  }
  await Promise.all(ops);

  return ledgerRows;
}

/**
 * Fast targeted ledger rebuild ONLY for specific streamKeys (`dcmId|materialType|commodityId`).
 * Used on draft saves, single submissions, unlocks, and single-entry corrections so other streams
 * and DCMs are never touched or re-inserted!
 */
export async function rebuildStreamsLedger(streamKeys = []) {
  const uniqueStreams = [...new Set(streamKeys.filter(Boolean))];
  if (uniqueStreams.length === 0) return [];
  const dcmIds = [...new Set(uniqueStreams.map((k) => k.split('|')[0]))];

  const [dcms, submissions, drafts] = await Promise.all([
    Dcm.find({ id: { $in: dcmIds } }).lean(),
    DailySubmission.find({ 'entries.dcmId': { $in: dcmIds } }).lean(),
    DailyDraft.find({ 'entries.dcmId': { $in: dcmIds } }).lean(),
  ]);

  const targetStreamSet = new Set(uniqueStreams);
  const { ledgerRows } = computeLedgerFromMemory({ dcms, submissions, drafts });
  const scopedRows = ledgerRows.filter((r) => targetStreamSet.has(r.streamKey));

  const keptKeys = scopedRows.map((r) => r.key);
  const ops = [
    StockLedger.deleteMany({
      streamKey: { $in: uniqueStreams },
      ...(keptKeys.length ? { key: { $nin: keptKeys } } : {}),
    }),
  ];
  if (scopedRows.length > 0) {
    ops.push(
      StockLedger.bulkWrite(
        scopedRows.map((r) => ({
          replaceOne: { filter: { key: r.key }, replacement: r, upsert: true },
        })),
        { ordered: false }
      )
    );
  }
  await Promise.all(ops);
  return scopedRows;
}
