export function toNum(value) {
  if (value === '' || value === null || value === undefined) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function roundQty(value) {
  const n = toNum(value);
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Core business formula (all values in kg):
 * Closing Stock = (Opening Stock + Inward Stock) - (Processing + Wastage)
 * SFG dispatch quantities are NEVER part of this formula.
 */
export function calculateAvailableStock(openingStock, inward) {
  return roundQty(toNum(openingStock) + toNum(inward));
}

export function calculateClosingStock(openingStock, inward, processing, wastage) {
  return roundQty(
    (toNum(openingStock) + toNum(inward)) - (toNum(processing) + toNum(wastage))
  );
}

export function calculateWastagePct(wastage, available) {
  const avail = toNum(available);
  if (avail <= 0) return 0;
  return roundQty((toNum(wastage) / avail) * 100);
}

export function calculateProcessingYieldPct(sfgDispatchKg, rmProcessingKg) {
  const proc = toNum(rmProcessingKg);
  if (proc <= 0) return 0;
  return roundQty((toNum(sfgDispatchKg) / proc) * 100);
}

/**
 * Summarizes an array of daily entries or ledger rows while keeping RM and SFG strictly separated.
 */
export function summarizeEntries(entries = []) {
  const dcmSet = new Set();
  let rmOpening = 0;
  let rmInward = 0;
  let rmProcessing = 0;
  let rmWastage = 0;
  let rmClosing = 0;
  let rmCount = 0;

  let sfgOpening = 0;
  let sfgInward = 0;
  let sfgProcessing = 0;
  let sfgWastage = 0;
  let sfgClosing = 0;
  let sfgDispatchKg = 0;
  let sfgDispatchBags = 0;
  let sfgCount = 0;

  let activeDcmSet = new Set();

  for (const row of entries) {
    if (!row) continue;
    if (row.dcmId) dcmSet.add(row.dcmId);
    const hasActivity =
      toNum(row.inward) > 0 ||
      toNum(row.processing) > 0 ||
      toNum(row.wastage) > 0 ||
      toNum(row.sfgDispatchKg) > 0 ||
      toNum(row.sfgDispatchBags) > 0;
    if (hasActivity && row.dcmId) activeDcmSet.add(row.dcmId);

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
