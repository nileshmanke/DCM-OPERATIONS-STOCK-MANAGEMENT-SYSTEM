import React, { useMemo, useState } from 'react';
import { Eye, LockOpen, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ExportButtons } from '../../components/common/ExportButtons';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SubmissionReviewModal } from '../../components/forms/SubmissionReviewModal';
import { DataTable } from '../../components/tables/DataTable';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  exportRowsToCsv,
  exportSheetsToExcel,
  filterRows,
} from '../../services/reportService';
import { getSubmissionForFeDate } from '../../services/submissionService';
import { summarizeEntries } from '../../utils/calculations';
import { formatBags, formatDate, formatKg, formatNumber } from '../../utils/formatters';

export function AdminDailyReports() {
  const { currentUser } = useAuth();
  const {
    enrichedLedgerRows,
    dailySubmissions,
    dcms,
    fcs,
    fes,
    rmCommodities,
    sfgCommodities,
    dateBounds,
    unlockSubmission,
  } = useAppData();

  const [exactDate, setExactDate] = useState(dateBounds.maxDate || '');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [dcmId, setDcmId] = useState('ALL');
  const [fcId, setFcId] = useState('ALL');
  const [feId, setFeId] = useState('ALL');
  const [materialType, setMaterialType] = useState('ALL');
  const [commodityId, setCommodityId] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [inspectSub, setInspectSub] = useState(null);
  const [unlockTarget, setUnlockTarget] = useState(null);

  const commodityOptions = useMemo(() => {
    if (materialType === 'RM') return rmCommodities;
    if (materialType === 'SFG') return sfgCommodities;
    return [
      ...rmCommodities.map((c) => ({ ...c, groupLabel: 'RM' })),
      ...sfgCommodities.map((c) => ({ ...c, groupLabel: 'SFG' })),
    ];
  }, [materialType, rmCommodities, sfgCommodities]);

  const filtered = useMemo(
    () =>
      filterRows(enrichedLedgerRows, {
        date: exactDate || undefined,
        dateFrom: exactDate ? undefined : dateFrom || undefined,
        dateTo: exactDate ? undefined : dateTo || undefined,
        dcmId,
        fcId,
        feId,
        materialType,
        commodityId,
        sourceStatus: statusFilter,
      }),
    [
      enrichedLedgerRows,
      exactDate,
      dateFrom,
      dateTo,
      dcmId,
      fcId,
      feId,
      materialType,
      commodityId,
      statusFilter,
    ]
  );

  const totals = useMemo(() => summarizeEntries(filtered), [filtered]);

  const resetFilters = () => {
    setExactDate('');
    setDateFrom('');
    setDateTo('');
    setDcmId('ALL');
    setFcId('ALL');
    setFeId('ALL');
    setMaterialType('ALL');
    setCommodityId('ALL');
    setStatusFilter('ALL');
  };

  const handleConfirmUnlock = (reason) => {
    if (!unlockTarget) return;
    const res = unlockSubmission(unlockTarget.id, reason, currentUser);
    if (!res.ok) toast.error(res.error);
    else toast.success(`Unlocked ${unlockTarget.feName}'s report for ${formatDate(unlockTarget.date)}.`);
    setUnlockTarget(null);
    setInspectSub(null);
  };

  const exportCols = [
    { key: 'date', label: 'Date' },
    { key: 'dcmName', label: 'DCM Name' },
    { key: 'fcName', label: 'FC Name' },
    { key: 'feName', label: 'FE Name' },
    { key: 'materialType', label: 'Commodity Type' },
    { key: 'commodityName', label: 'Commodity' },
    { key: 'openingStock', label: 'Opening Stock (kg)' },
    { key: 'inward', label: 'Inward (kg)' },
    { key: 'processing', label: 'Processing (kg)' },
    { key: 'wastage', label: 'Wastage (kg)' },
    { key: 'closingStock', label: 'Closing Stock (kg)' },
    { key: 'sfgDispatchKg', label: 'SFG Dispatch (kg)' },
    { key: 'sfgDispatchBags', label: 'SFG Dispatch (Bags)' },
    { key: 'sourceStatus', label: 'Submission Status' },
  ];

  const metaLines = [
    `Filter Date: ${exactDate || `${dateFrom || 'Start'} to ${dateTo || 'End'}`}`,
    `Material Type: ${materialType}`,
    `Status: ${statusFilter}`,
    `Records: ${filtered.length}`,
  ];

  const columns = [
    { key: 'date', label: 'Date', render: (r) => <span className="whitespace-nowrap font-medium">{formatDate(r.date)}</span> },
    { key: 'dcmName', label: 'DCM Name', render: (r) => <span className="font-semibold text-slate-900">{r.dcmName}</span> },
    { key: 'fcName', label: 'FC' },
    { key: 'feName', label: 'FE' },
    { key: 'materialType', label: 'Type', render: (r) => <StatusBadge status={r.materialType} size="xs" /> },
    { key: 'commodityName', label: 'Commodity' },
    { key: 'openingStock', label: 'Opening', align: 'right', render: (r) => formatNumber(r.openingStock) },
    { key: 'inward', label: 'Inward', align: 'right', render: (r) => <span className="font-medium text-emerald-700">{formatNumber(r.inward)}</span> },
    { key: 'processing', label: 'Processing', align: 'right', render: (r) => formatNumber(r.processing) },
    { key: 'wastage', label: 'Wastage', align: 'right', render: (r) => <span className="text-rose-600">{formatNumber(r.wastage)}</span> },
    { key: 'closingStock', label: 'Closing', align: 'right', render: (r) => <strong>{formatNumber(r.closingStock)}</strong> },
    { key: 'sfgDispatchKg', label: 'SFG (kg)', align: 'right', render: (r) => (r.materialType === 'SFG' ? <span className="font-semibold text-violet-700">{formatNumber(r.sfgDispatchKg)}</span> : '—') },
    { key: 'sfgDispatchBags', label: 'Bags', align: 'right', render: (r) => (r.materialType === 'SFG' ? formatBags(r.sfgDispatchBags) : '—') },
    { key: 'sourceStatus', label: 'Status', render: (r) => <StatusBadge status={r.sourceStatus} size="xs" /> },
    {
      key: 'actions',
      label: 'Report',
      sortable: false,
      searchable: false,
      align: 'right',
      render: (r) => {
        const sub = getSubmissionForFeDate(dailySubmissions, r.feId, r.date);
        if (!sub) return <span className="text-[11px] text-slate-400">Draft</span>;
        return (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setInspectSub(sub)}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              title="View full FE report & history"
            >
              <Eye className="h-4 w-4" />
            </button>
            {sub.locked && (
              <button
                type="button"
                onClick={() => setUnlockTarget(sub)}
                className="rounded-lg p-1 text-amber-600 hover:bg-amber-50"
                title="Unlock report"
              >
                <LockOpen className="h-4 w-4" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Daily Reports"
        subtitle="Inspect all FE submissions and drafts, compare revision history, unlock reports, and export filtered datasets."
        actions={
          <ExportButtons
            onCsv={() =>
              exportRowsToCsv({
                rows: filtered,
                columns: exportCols,
                filename: `dcm-daily-reports-${exactDate || 'filtered'}.csv`,
                metaLines,
              })
            }
            onExcel={() =>
              exportSheetsToExcel({
                filename: `dcm-daily-reports-${exactDate || 'filtered'}.xlsx`,
                sheets: [{ name: 'Daily Reports', columns: exportCols, rows: filtered, metaLines }],
              })
            }
            onPrint={() => window.print()}
            disabled={!filtered.length}
          />
        }
      />

      {/* Multi-Facet Filter Bar */}
      <div className="erp-card p-4 no-print">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">Exact Date</label>
            <input
              type="date"
              value={exactDate}
              onChange={(e) => {
                setExactDate(e.target.value);
                if (e.target.value) {
                  setDateFrom('');
                  setDateTo('');
                }
              }}
              className="erp-input py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">From Date (Range)</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setExactDate('');
              }}
              className="erp-input py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">To Date (Range)</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setExactDate('');
              }}
              className="erp-input py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">FC</label>
            <select value={fcId} onChange={(e) => setFcId(e.target.value)} className="erp-input py-1.5 text-xs">
              <option value="ALL">All FCs</option>
              {fcs.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">FE</label>
            <select value={feId} onChange={(e) => setFeId(e.target.value)} className="erp-input py-1.5 text-xs">
              <option value="ALL">All FEs</option>
              {fes.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">DCM</label>
            <select value={dcmId} onChange={(e) => setDcmId(e.target.value)} className="erp-input py-1.5 text-xs">
              <option value="ALL">All DCMs</option>
              {dcms.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">Category (RM / SFG)</label>
            <select
              value={materialType}
              onChange={(e) => {
                setMaterialType(e.target.value);
                setCommodityId('ALL');
              }}
              className="erp-input py-1.5 text-xs"
            >
              <option value="ALL">All (RM & SFG)</option>
              <option value="RM">RM Only</option>
              <option value="SFG">SFG Only</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">Commodity</label>
            <select value={commodityId} onChange={(e) => setCommodityId(e.target.value)} className="erp-input py-1.5 text-xs">
              <option value="ALL">All Commodities</option>
              {commodityOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.groupLabel ? `[${c.groupLabel}] ${c.name}` : c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">Status</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="erp-input py-1.5 text-xs">
              <option value="ALL">All Statuses</option>
              <option value="Submitted">Submitted</option>
              <option value="Resubmitted">Resubmitted</option>
              <option value="Unlocked">Unlocked</option>
              <option value="Draft">Draft</option>
            </select>
          </div>
          <div className="flex items-end">
            <button type="button" onClick={resetFilters} className="erp-btn-secondary w-full py-1.5 text-xs">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All
            </button>
          </div>
        </div>
      </div>

      {/* Filtered KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Rows Matched', value: filtered.length },
          { label: 'RM Inward', value: formatKg(totals.rmInward) },
          { label: 'RM Processing', value: formatKg(totals.rmProcessing) },
          { label: 'RM Wastage', value: formatKg(totals.rmWastage) },
          { label: 'RM Closing (Sum)', value: formatKg(totals.rmClosing) },
          { label: 'SFG Dispatch', value: `${formatKg(totals.sfgDispatchKg)} (${formatBags(totals.sfgDispatchBags)} bags)` },
        ].map((k) => (
          <div key={k.label} className="erp-card px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{k.label}</p>
            <p className="mt-1 text-base font-bold text-slate-900 tabular-nums">{k.value}</p>
          </div>
        ))}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        defaultSortKey="date"
        defaultSortDir="desc"
        searchPlaceholder="Quick search DCM, FE, FC, commodity..."
      />

      <SubmissionReviewModal
        open={Boolean(inspectSub)}
        onClose={() => setInspectSub(null)}
        submission={inspectSub}
        isAdmin
        onRequestUnlock={(sub) => setUnlockTarget(sub)}
      />

      <ConfirmDialog
        open={Boolean(unlockTarget)}
        onClose={() => setUnlockTarget(null)}
        onConfirm={handleConfirmUnlock}
        title="Unlock Submitted Report"
        variant="warning"
        requireReason
        reasonLabel="Reason for Unlocking"
        confirmLabel="Confirm & Unlock"
        description={
          unlockTarget
            ? `Unlock ${unlockTarget.feName}'s report for ${formatDate(unlockTarget.date)} (v${unlockTarget.version}) so the FE can correct and resubmit it?`
            : ''
        }
      />
    </div>
  );
}
