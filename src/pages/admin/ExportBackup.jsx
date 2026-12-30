import React, { useMemo, useRef, useState } from 'react';
import {
  Database,
  Download,
  FileSpreadsheet,
  HardDrive,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { PageHeader } from '../../components/common/PageHeader';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  exportFullBackupJson,
  getStorageUsageReport,
  parseAndValidateBackup,
} from '../../services/localStorageService';
import {
  exportRowsToCsv,
  exportSheetsToExcel,
  filterRows,
} from '../../services/reportService';
import { formatBytes } from '../../utils/formatters';

export function ExportBackup() {
  const { currentUser } = useAuth();
  const {
    dcms,
    fcs,
    fes,
    fcMap,
    feMap,
    enrichedLedgerRows,
    rmCommodities,
    sfgCommodities,
    dateBounds,
    restoreFromBackupData,
    resetDemoData,
  } = useAppData();

  const [dateFrom, setDateFrom] = useState(dateBounds.minDate || '');
  const [dateTo, setDateTo] = useState(dateBounds.maxDate || '');
  const [feId, setFeId] = useState('ALL');
  const [materialType, setMaterialType] = useState('ALL');

  const restoreRef = useRef(null);
  const [pendingRestore, setPendingRestore] = useState(null);
  const [resetOpen, setResetOpen] = useState(false);

  const storageReport = useMemo(() => getStorageUsageReport(), [enrichedLedgerRows, dcms, fes]);

  const filtered = useMemo(
    () => filterRows(enrichedLedgerRows, { dateFrom, dateTo, feId, materialType }),
    [enrichedLedgerRows, dateFrom, dateTo, feId, materialType]
  );

  const ledgerCols = [
    { key: 'date', label: 'Date' },
    { key: 'dcmId', label: 'DCM ID' },
    { key: 'dcmName', label: 'DCM Name' },
    { key: 'fcName', label: 'FC Name' },
    { key: 'feName', label: 'FE Name' },
    { key: 'materialType', label: 'Type' },
    { key: 'commodityName', label: 'Commodity' },
    { key: 'openingStock', label: 'Opening (kg)' },
    { key: 'inward', label: 'Inward (kg)' },
    { key: 'processing', label: 'Processing (kg)' },
    { key: 'wastage', label: 'Wastage (kg)' },
    { key: 'closingStock', label: 'Closing (kg)' },
    { key: 'sfgDispatchKg', label: 'SFG Dispatch (kg)' },
    { key: 'sfgDispatchBags', label: 'SFG Dispatch (Bags)' },
    { key: 'sourceStatus', label: 'Status' },
  ];

  const metaLines = [
    `Date Range: ${dateFrom || 'Start'} to ${dateTo || 'End'}`,
    `FE Filter: ${feId === 'ALL' ? 'All FEs' : feMap.get(feId)?.name}`,
    `Category: ${materialType}`,
  ];

  const handleFullExcelExport = () => {
    exportSheetsToExcel({
      filename: `dcm-ops-full-export-${dateFrom || 'all'}-${dateTo || 'all'}.xlsx`,
      sheets: [
        { name: 'Stock Ledger', columns: ledgerCols, rows: filtered, metaLines },
        {
          name: 'DCM Master',
          columns: [
            { key: 'id', label: 'DCM ID' },
            { key: 'name', label: 'DCM Name' },
            { key: 'cluster', label: 'Cluster' },
            { key: 'village', label: 'Village' },
            { label: 'FC', value: (r) => fcMap.get(r.fcId)?.name || '' },
            { label: 'FE', value: (r) => feMap.get(r.feId)?.name || '' },
            { key: 'status', label: 'Status' },
          ],
          rows: dcms,
        },
        {
          name: 'Commodities',
          columns: [
            { key: 'category', label: 'Category' },
            { key: 'id', label: 'ID' },
            { key: 'name', label: 'Name' },
            { key: 'status', label: 'Status' },
          ],
          rows: [
            ...rmCommodities.map((c) => ({ ...c, category: 'RM' })),
            ...sfgCommodities.map((c) => ({ ...c, category: 'SFG' })),
          ],
        },
      ],
    });
    toast.success('Multi-sheet Excel workbook downloaded.');
  };

  const handleBackupDownload = () => {
    const res = exportFullBackupJson();
    toast.success(`Backup saved: ${res.filename} (${formatBytes(res.bytes)})`);
  };

  const handleRestoreFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const check = parseAndValidateBackup(String(ev.target?.result || ''));
      if (!check.valid) {
        toast.error(check.error);
        return;
      }
      setPendingRestore({ filename: file.name, ...check });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Export, Backup & Storage"
        subtitle="Export filtered operational reports (CSV/Excel), manage full JSON backups, and monitor Local Storage usage."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Filtered Report Export */}
        <div className="erp-card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Export Filtered Reports</h3>
              <p className="text-xs text-slate-500">Includes active filters and date range in file header.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-slate-600">From Date</label>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="erp-input py-1.5" />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-600">To Date</label>
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="erp-input py-1.5" />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-600">FE</label>
              <select value={feId} onChange={(e) => setFeId(e.target.value)} className="erp-input py-1.5">
                <option value="ALL">All FEs</option>
                {fes.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-600">Category</label>
              <select value={materialType} onChange={(e) => setMaterialType(e.target.value)} className="erp-input py-1.5">
                <option value="ALL">All (RM & SFG)</option>
                <option value="RM">RM Only</option>
                <option value="SFG">SFG Only</option>
              </select>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Matched records: <strong className="text-slate-900">{filtered.length}</strong>
          </p>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() =>
                exportRowsToCsv({
                  rows: filtered,
                  columns: ledgerCols,
                  filename: `dcm-ledger-${dateFrom || 'all'}.csv`,
                  metaLines,
                })
              }
              disabled={!filtered.length}
              className="erp-btn-secondary flex-1"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleFullExcelExport}
              className="erp-btn-primary flex-1"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Multi-Sheet Excel
            </button>
          </div>
        </div>

        {/* JSON Backup & Restore */}
        <div className="erp-card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">JSON Backup &amp; Restore</h3>
              <p className="text-xs text-slate-500">Snapshot or restore all Version 1 Local Storage collections.</p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
            Current snapshot contains <strong>{dcms.length} DCMs</strong>, <strong>{fcs.length} FCs</strong>,{' '}
            <strong>{fes.length} FEs</strong>, <strong>{rmCommodities.length} RM</strong> &amp;{' '}
            <strong>{sfgCommodities.length} SFG</strong> commodities, and{' '}
            <strong>{enrichedLedgerRows.length} ledger rows</strong>.
          </div>

          <input ref={restoreRef} type="file" accept=".json" onChange={handleRestoreFile} className="hidden" />

          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={handleBackupDownload} className="erp-btn-navy flex-1">
              <Download className="h-4 w-4" />
              Download Backup (.json)
            </button>
            <button type="button" onClick={() => restoreRef.current?.click()} className="erp-btn-secondary flex-1">
              <Upload className="h-4 w-4 text-emerald-600" />
              Restore Backup
            </button>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Local Storage to Fresh 100 Dummy DCM Seed
            </button>
          </div>
        </div>
      </div>

      {/* Local Storage Usage Breakdown */}
      <div className="erp-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <HardDrive className="h-5 w-5 text-navy-900" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Browser Local Storage Usage (12 Keys)</h3>
              <p className="text-xs text-slate-500">
                Using {formatBytes(storageReport.totalBytes)} of ~{formatBytes(storageReport.estimatedQuotaBytes)} typical browser quota ({storageReport.usagePct.toFixed(1)}%)
              </p>
            </div>
          </div>
        </div>
        <div className="mb-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${
              storageReport.usagePct > 80 ? 'bg-rose-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.max(1, storageReport.usagePct)}%` }}
          />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {storageReport.items.map((item) => (
            <div key={item.key} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2 text-xs">
              <span className="font-mono font-medium text-slate-700">{item.key}</span>
              <span className="font-bold text-slate-900 tabular-nums">{formatBytes(item.bytes)}</span>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingRestore)}
        onClose={() => setPendingRestore(null)}
        onConfirm={() => {
          const res = restoreFromBackupData(pendingRestore.data, currentUser);
          if (!res.ok) toast.error(res.error);
          else toast.success('Backup restored successfully and stock ledger recalculated.');
          setPendingRestore(null);
        }}
        title="Restore JSON Backup?"
        variant="warning"
        confirmLabel="Restore & Replace Data"
        description={
          pendingRestore
            ? `Validated "${pendingRestore.filename}" (schema v${pendingRestore.schemaVersion}): ${pendingRestore.counts.dcms} DCMs, ${pendingRestore.counts.fes} FEs, ${pendingRestore.counts.fcs} FCs, ${pendingRestore.counts.submissions} submissions, ${pendingRestore.counts.drafts} drafts. Restoring will replace current browser data.`
            : ''
        }
      />

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemoData(currentUser);
          toast.success('Database reset to fresh 100 unique dummy DCMs.');
          setResetOpen(false);
        }}
        title="Reset All Data to Demo Seed?"
        variant="danger"
        confirmLabel="Reset Everything"
        description="This will erase any newly added DCMs, FEs, drafts, and submissions stored in Local Storage and reload the clean 100 unique dummy DCMs (all assigned to fe1, zero entries). Download a JSON backup first if you want to keep your changes."
      />
    </div>
  );
}
