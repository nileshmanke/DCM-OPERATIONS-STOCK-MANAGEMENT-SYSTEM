import * as XLSX from 'xlsx';
import {
  calculateProcessingYieldPct,
  calculateWastagePct,
  roundQty,
  summarizeEntries,
  toNum,
} from '../utils/calculations';
import { downloadFile, escapeCsvCell } from '../utils/formatters';
import { getFeDateStatus, getSubmissionForFeDate } from './submissionService';

/**
 * Enriches ledger rows with human-readable DCM, FC, FE, and Commodity names.
 */
export function enrichLedgerRows({
  ledgerRows = [],
  dcms = [],
  fcs = [],
  fes = [],
  rmCommodities = [],
  sfgCommodities = [],
}) {
  const dcmMap = new Map(dcms.map((d) => [d.id, d]));
  const fcMap = new Map(fcs.map((f) => [f.id, f]));
  const feMap = new Map(fes.map((f) => [f.id, f]));
  const rmMap = new Map(rmCommodities.map((c) => [c.id, c]));
  const sfgMap = new Map(sfgCommodities.map((c) => [c.id, c]));

  return ledgerRows.map((row) => {
    const dcm = dcmMap.get(row.dcmId);
    const fcId = row.fcId || dcm?.fcId || '';
    const feId = row.feId || dcm?.feId || '';
    const commMap = row.materialType === 'SFG' ? sfgMap : rmMap;
    const commodity = commMap.get(row.commodityId);

    return {
      ...row,
      dcmName: dcm?.name || row.dcmId,
      cluster: dcm?.cluster || '',
      village: dcm?.village || '',
      fcId,
      fcName: fcMap.get(fcId)?.name || 'Unassigned',
      feId,
      feName: feMap.get(feId)?.name || 'Unassigned',
      commodityName: commodity?.name || row.commodityId,
    };
  });
}

export function buildFeMonitoringForDate({
  date,
  fes = [],
  dcms = [],
  submissions = [],
  drafts = [],
  ledgerRows = [],
}) {
  const dateRows = ledgerRows.filter((r) => r.date === date);

  return fes.map((fe) => {
    const assignedDcms = dcms.filter((d) => d.feId === fe.id && d.status === 'Active');
    const assignedIds = new Set(assignedDcms.map((d) => d.id));
    const feDateRows = dateRows.filter((r) => r.feId === fe.id || assignedIds.has(r.dcmId));
    const completedIds = new Set(
      feDateRows
        .filter((r) => assignedIds.has(r.dcmId))
        .map((r) => r.dcmId)
    );
    const status = getFeDateStatus(submissions, drafts, fe.id, date);
    const submission = getSubmissionForFeDate(submissions, fe.id, date);
    const summary = summarizeEntries(feDateRows);
    const completed = completedIds.size;
    const pending = Math.max(0, assignedDcms.length - completed);
    const progressPct = assignedDcms.length > 0 ? Math.round((completed / assignedDcms.length) * 100) : 0;

    return {
      feId: fe.id,
      feName: fe.name,
      username: fe.username,
      statusAccount: fe.status,
      assignedCount: assignedDcms.length,
      completedCount: completed,
      pendingCount: pending,
      progressPct,
      submissionStatus: status,
      submission,
      summary,
    };
  });
}

export function filterRows(rows, filters = {}) {
  return rows.filter((row) => {
    if (filters.date && row.date !== filters.date) return false;
    if (filters.dateFrom && row.date < filters.dateFrom) return false;
    if (filters.dateTo && row.date > filters.dateTo) return false;
    if (filters.dcmId && filters.dcmId !== 'ALL' && row.dcmId !== filters.dcmId) return false;
    if (filters.fcId && filters.fcId !== 'ALL' && row.fcId !== filters.fcId) return false;
    if (filters.feId && filters.feId !== 'ALL' && row.feId !== filters.feId) return false;
    if (
      filters.materialType &&
      filters.materialType !== 'ALL' &&
      row.materialType !== filters.materialType
    ) {
      return false;
    }
    if (
      filters.commodityId &&
      filters.commodityId !== 'ALL' &&
      row.commodityId !== filters.commodityId
    ) {
      return false;
    }
    if (
      filters.sourceStatus &&
      filters.sourceStatus !== 'ALL' &&
      row.sourceStatus !== filters.sourceStatus
    ) {
      return false;
    }
    return true;
  });
}

export function buildDayWiseSeries(rows = [], submissions = []) {
  const byDate = new Map();
  for (const row of rows) {
    if (!byDate.has(row.date)) byDate.set(row.date, []);
    byDate.get(row.date).push(row);
  }
  const subByDate = new Map();
  for (const s of submissions) {
    if (s.status === 'Submitted' || s.status === 'Resubmitted') {
      subByDate.set(s.date, (subByDate.get(s.date) || 0) + 1);
    }
  }

  return [...byDate.keys()]
    .sort()
    .map((date) => {
      const dateRows = byDate.get(date);
      const s = summarizeEntries(dateRows);
      const available = s.rmOpening + s.rmInward;
      return {
        date,
        ...s,
        wastagePct: calculateWastagePct(s.rmWastage, available),
        yieldPct: calculateProcessingYieldPct(s.sfgDispatchKg, s.rmProcessing),
        submittedFes: subByDate.get(date) || 0,
      };
    });
}

export function buildCommodityBreakdown(rows = []) {
  const map = new Map();
  for (const row of rows) {
    const key = `${row.materialType}|${row.commodityId}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        materialType: row.materialType,
        commodityId: row.commodityId,
        commodityName: row.commodityName || row.commodityId,
        openingStock: 0,
        inward: 0,
        processing: 0,
        wastage: 0,
        closingStock: 0,
        sfgDispatchKg: 0,
        sfgDispatchBags: 0,
        records: 0,
        latestByDcm: new Map(),
      });
    }
    const item = map.get(key);
    item.inward += toNum(row.inward);
    item.processing += toNum(row.processing);
    item.wastage += toNum(row.wastage);
    item.sfgDispatchKg += toNum(row.sfgDispatchKg);
    item.sfgDispatchBags += toNum(row.sfgDispatchBags);
    item.records += 1;

    // Track earliest opening & latest closing per DCM
    const prev = item.latestByDcm.get(row.dcmId);
    if (!prev) {
      item.latestByDcm.set(row.dcmId, {
        minDate: row.date,
        opening: toNum(row.openingStock),
        maxDate: row.date,
        closing: toNum(row.closingStock),
      });
    } else {
      if (row.date < prev.minDate) {
        prev.minDate = row.date;
        prev.opening = toNum(row.openingStock);
      }
      if (row.date > prev.maxDate) {
        prev.maxDate = row.date;
        prev.closing = toNum(row.closingStock);
      }
    }
  }

  return [...map.values()]
    .map((item) => {
      let opening = 0;
      let closing = 0;
      for (const d of item.latestByDcm.values()) {
        opening += d.opening;
        closing += d.closing;
      }
      return {
        key: item.key,
        materialType: item.materialType,
        commodityId: item.commodityId,
        commodityName: item.commodityName,
        dcmCount: item.latestByDcm.size,
        records: item.records,
        openingStock: roundQty(opening),
        inward: roundQty(item.inward),
        processing: roundQty(item.processing),
        wastage: roundQty(item.wastage),
        closingStock: roundQty(closing),
        sfgDispatchKg: roundQty(item.sfgDispatchKg),
        sfgDispatchBags: Math.round(item.sfgDispatchBags),
        wastagePct: calculateWastagePct(item.wastage, opening + item.inward),
      };
    })
    .sort((a, b) => {
      if (a.materialType !== b.materialType) return a.materialType.localeCompare(b.materialType);
      return b.inward + b.sfgDispatchKg - (a.inward + a.sfgDispatchKg);
    });
}

export function buildFePerformanceList({ fes = [], dcms = [], rows = [], submissions = [] }) {
  return fes.map((fe) => {
    const assignedDcms = dcms.filter((d) => d.feId === fe.id);
    const feRows = rows.filter((r) => r.feId === fe.id);
    const summary = summarizeEntries(feRows);
    const datesWithEntries = new Set(feRows.map((r) => r.date)).size;
    const submittedReports = submissions.filter(
      (s) => s.feId === fe.id && (s.status === 'Submitted' || s.status === 'Resubmitted')
    ).length;

    return {
      feId: fe.id,
      feName: fe.name,
      username: fe.username,
      status: fe.status,
      assignedDcms: assignedDcms.length,
      activeDcmEntries: summary.activeDcmCount,
      datesWithEntries,
      submittedReports,
      rmInward: summary.rmInward,
      rmProcessing: summary.rmProcessing,
      rmWastage: summary.rmWastage,
      sfgDispatchKg: summary.sfgDispatchKg,
      sfgDispatchBags: summary.sfgDispatchBags,
      wastagePct: calculateWastagePct(summary.rmWastage, summary.rmOpening + summary.rmInward),
    };
  });
}

export function getAvailableDateBounds(ledgerRows = []) {
  if (!ledgerRows.length) return { minDate: '', maxDate: '', dates: [] };
  const dateSet = new Set(ledgerRows.map((r) => r.date));
  const dates = [...dateSet].sort();
  return {
    minDate: dates[0],
    maxDate: dates[dates.length - 1],
    dates,
  };
}

export function exportRowsToCsv({ rows = [], columns = [], filename = 'export.csv', metaLines = [] }) {
  const headerLines = metaLines.map((line) => escapeCsvCell(`# ${line}`));
  const colLine = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const dataLines = rows.map((row) =>
    columns
      .map((c) => {
        const raw = typeof c.value === 'function' ? c.value(row) : row[c.key];
        return escapeCsvCell(raw);
      })
      .join(',')
  );
  const csv = [...headerLines, colLine, ...dataLines].join('\r\n');
  downloadFile(csv, filename, 'text/csv;charset=utf-8;');
}

export function exportSheetsToExcel({ sheets = [], filename = 'export.xlsx' }) {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const aoa = [];
    if (sheet.metaLines?.length) {
      for (const line of sheet.metaLines) aoa.push([line]);
      aoa.push([]);
    }
    aoa.push(sheet.columns.map((c) => c.label));
    for (const row of sheet.rows || []) {
      aoa.push(
        sheet.columns.map((c) => (typeof c.value === 'function' ? c.value(row) : row[c.key] ?? ''))
      );
    }
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    // Auto column widths
    ws['!cols'] = sheet.columns.map((c) => ({ wch: Math.max(12, Math.min(34, String(c.label).length + 6)) }));
    XLSX.utils.book_append_sheet(wb, ws, String(sheet.name || 'Report').slice(0, 31));
  }
  XLSX.writeFile(wb, filename);
}
