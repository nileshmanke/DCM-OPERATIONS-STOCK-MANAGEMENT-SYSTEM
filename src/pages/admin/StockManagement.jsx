import React, { useMemo, useState } from 'react';
import { Edit3, History, Loader2, Warehouse } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable } from '../../components/tables/DataTable';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { getLatestBalances } from '../../services/stockCalculationService';
import { formatDate, formatDateTime, formatKg, formatNumber } from '../../utils/formatters';

export function StockManagement() {
  const { currentUser } = useAuth();
  const {
    dcms,
    fcs,
    fes,
    fcMap,
    feMap,
    rmCommodities,
    sfgCommodities,
    streamIndex,
    dailySubmissions,
    auditLogs,
    dcmMap,
    rmMap,
    sfgMap,
    updateDcmInitialBalance,
    applyHistoricalCorrection,
  } = useAppData();

  const [tab, setTab] = useState('balances'); // 'balances' | 'corrections' | 'audit'
  const [materialFilter, setMaterialFilter] = useState('RM');
  const [fcFilter, setFcFilter] = useState('ALL');
  const [feFilter, setFeFilter] = useState('ALL');

  // Initial balance edit modal
  const [initModal, setInitModal] = useState(null);
  const [initVal, setInitVal] = useState('');
  const [initReason, setInitReason] = useState('');
  const [savingInit, setSavingInit] = useState(false);

  // Historical correction modal
  const [corrModal, setCorrModal] = useState(null);
  const [corrForm, setCorrForm] = useState({ inward: 0, processing: 0, wastage: 0, sfgDispatchKg: 0, sfgDispatchBags: 0, reason: '' });
  const [savingCorr, setSavingCorr] = useState(false);

  const balances = useMemo(() => {
    return getLatestBalances({
      dcms,
      rmCommodities,
      sfgCommodities,
      streamIndex,
      materialTypeFilter: materialFilter,
    })
      .filter((b) => (fcFilter === 'ALL' ? true : b.fcId === fcFilter))
      .filter((b) => (feFilter === 'ALL' ? true : b.feId === feFilter))
      .map((b) => ({
        ...b,
        fcName: fcMap.get(b.fcId)?.name || '—',
        feName: feMap.get(b.feId)?.name || '—',
      }));
  }, [dcms, rmCommodities, sfgCommodities, streamIndex, materialFilter, fcFilter, feFilter, fcMap, feMap]);

  // Flatten submitted entries for historical correction table
  const submittedEntries = useMemo(() => {
    const out = [];
    for (const sub of dailySubmissions) {
      if (sub.status !== 'Submitted' && sub.status !== 'Resubmitted') continue;
      for (const e of sub.entries || []) {
        const commName =
          e.materialType === 'SFG'
            ? sfgMap.get(e.commodityId)?.name || e.commodityId
            : rmMap.get(e.commodityId)?.name || e.commodityId;
        out.push({
          ...e,
          submissionId: sub.id,
          date: sub.date,
          feName: sub.feName,
          dcmName: dcmMap.get(e.dcmId)?.name || e.dcmId,
          commodityName: commName,
          version: sub.version || 1,
        });
      }
    }
    return out.sort((a, b) => b.date.localeCompare(a.date));
  }, [dailySubmissions, dcmMap, rmMap, sfgMap]);

  const stockAuditLogs = useMemo(
    () =>
      auditLogs.filter(
        (l) =>
          l.targetType === 'STOCK' ||
          l.action.includes('STOCK') ||
          l.action.includes('OPENING') ||
          l.action.includes('UNLOCK')
      ),
    [auditLogs]
  );

  const handleSaveInitialBalance = async (e) => {
    e.preventDefault();
    if (savingInit) return;
    if (!initReason.trim()) {
      toast.error('Please enter a reason for the audit log.');
      return;
    }
    setSavingInit(true);
    try {
      const res = await updateDcmInitialBalance(
        initModal.dcmId,
        initModal.materialType,
        initModal.commodityId,
        initVal,
        initReason
      );
      if (!res.ok) {
        toast.error(res.error || 'Failed to update initial balance.');
        return;
      }
      toast.success(`Updated initial balance and recalculated all subsequent stock days.`);
      setInitModal(null);
    } finally {
      setSavingInit(false);
    }
  };

  const handleSaveHistoricalCorrection = async (e) => {
    e.preventDefault();
    if (savingCorr) return;
    setSavingCorr(true);
    try {
      const res = await applyHistoricalCorrection({
        submissionId: corrModal.submissionId,
        entryId: corrModal.id,
        updates: corrForm,
        reason: corrForm.reason,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success('Historical correction applied. All downstream opening balances recalculated.');
      setCorrModal(null);
    } finally {
      setSavingCorr(false);
    }
  };

  const balanceCols = [
    { key: 'dcmName', label: 'DCM Name', render: (r) => <span className="font-semibold text-slate-900">{r.dcmName}</span> },
    { key: 'fcName', label: 'FC' },
    { key: 'feName', label: 'FE' },
    { key: 'materialType', label: 'Type', render: (r) => <StatusBadge status={r.materialType} size="xs" /> },
    { key: 'commodityName', label: 'Commodity' },
    {
      key: 'initialOpeningBalance',
      label: 'Initial Opening',
      align: 'right',
      render: (r) => formatKg(r.initialOpeningBalance),
    },
    {
      key: 'lastActivityDate',
      label: 'Last Entry Date',
      render: (r) => (r.lastActivityDate ? formatDate(r.lastActivityDate) : '—'),
    },
    {
      key: 'currentClosingStock',
      label: 'Current Closing',
      align: 'right',
      render: (r) => <strong className="text-emerald-700">{formatKg(r.currentClosingStock)}</strong>,
    },
    {
      key: 'actions',
      label: 'Configure',
      sortable: false,
      searchable: false,
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={() => {
            setInitModal(r);
            setInitVal(String(r.initialOpeningBalance || 0));
            setInitReason('');
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Edit3 className="h-3.5 w-3.5" />
          Init Balance
        </button>
      ),
    },
  ];

  const corrCols = [
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'dcmName', label: 'DCM Name', render: (r) => <span className="font-semibold text-slate-900">{r.dcmName}</span> },
    { key: 'feName', label: 'FE' },
    { key: 'materialType', label: 'Type', render: (r) => <StatusBadge status={r.materialType} size="xs" /> },
    { key: 'commodityName', label: 'Commodity' },
    { key: 'openingStock', label: 'Opening', align: 'right', render: (r) => formatNumber(r.openingStock) },
    { key: 'inward', label: 'Inward', align: 'right', render: (r) => formatNumber(r.inward) },
    { key: 'processing', label: 'Processing', align: 'right', render: (r) => formatNumber(r.processing) },
    { key: 'wastage', label: 'Wastage', align: 'right', render: (r) => formatNumber(r.wastage) },
    { key: 'closingStock', label: 'Closing', align: 'right', render: (r) => <strong>{formatNumber(r.closingStock)}</strong> },
    {
      key: 'actions',
      label: 'Correct',
      sortable: false,
      searchable: false,
      align: 'right',
      render: (r) => (
        <button
          type="button"
          onClick={() => {
            setCorrModal(r);
            setCorrForm({
              inward: r.inward,
              processing: r.processing,
              wastage: r.wastage,
              sfgDispatchKg: r.sfgDispatchKg || 0,
              sfgDispatchBags: r.sfgDispatchBags || 0,
              reason: '',
            });
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
        >
          <Edit3 className="h-3.5 w-3.5" />
          Correct
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Management & Ledger Control"
        subtitle="Manage initial opening balances, apply authorized historical corrections, and verify automatic carry-forward recalculation."
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'balances', label: 'Current Closing Balances', icon: Warehouse },
          { id: 'corrections', label: 'Authorized Historical Corrections', icon: Edit3 },
          { id: 'audit', label: `Stock Audit Trail (${stockAuditLogs.length})`, icon: History },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              tab === id
                ? 'bg-navy-900 text-white shadow-sm'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'balances' && (
        <DataTable
          data={balances}
          columns={balanceCols}
          searchPlaceholder="Search DCM or commodity..."
          toolbarLeft={
            <div className="flex flex-wrap items-center gap-2">
              <select value={materialFilter} onChange={(e) => setMaterialFilter(e.target.value)} className="erp-input w-auto py-1.5 text-xs">
                <option value="RM">RM Ledgers</option>
                <option value="SFG">SFG Ledgers</option>
                <option value="ALL">All Ledgers</option>
              </select>
              <select value={fcFilter} onChange={(e) => setFcFilter(e.target.value)} className="erp-input w-auto py-1.5 text-xs">
                <option value="ALL">All FCs</option>
                {fcs.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
              <select value={feFilter} onChange={(e) => setFeFilter(e.target.value)} className="erp-input w-auto py-1.5 text-xs">
                <option value="ALL">All FEs</option>
                {fes.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
          }
        />
      )}

      {tab === 'corrections' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <strong>Cascade Recalculation Guard:</strong> Editing any historical entry automatically recalculates opening &amp; closing balances across every subsequent day for that DCM and commodity. Corrections that cause negative future stock are blocked.
          </div>
          <DataTable
            data={submittedEntries}
            columns={corrCols}
            defaultSortKey="date"
            defaultSortDir="desc"
            searchPlaceholder="Search DCM, date, FE, commodity..."
          />
        </div>
      )}

      {tab === 'audit' && (
        <div className="erp-card divide-y divide-slate-100">
          {stockAuditLogs.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-500">No stock adjustment or unlock events recorded yet.</p>
          ) : (
            stockAuditLogs.map((log) => (
              <div key={log.id} className="p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{log.targetLabel}</span>
                  <span className="text-[11px] text-slate-400">{formatDateTime(log.timestamp)}</span>
                </div>
                <p className="mt-1 text-slate-600">{log.details}</p>
                {log.reason && <p className="mt-1 text-amber-800"><strong>Reason:</strong> {log.reason}</p>}
                <p className="mt-1 text-[10px] font-semibold uppercase text-slate-400">
                  {log.action.replace(/_/g, ' ')} · by {log.actorName}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Initial Opening Balance Modal */}
      <Modal
        open={Boolean(initModal)}
        onClose={() => setInitModal(null)}
        title="Configure Initial Opening Balance"
        subtitle={initModal ? `${initModal.dcmName} · ${initModal.commodityName} (${initModal.materialType})` : ''}
        footer={
          <>
            <button type="button" disabled={savingInit} onClick={() => setInitModal(null)} className="erp-btn-secondary">Cancel</button>
            <button type="submit" disabled={savingInit} form="init-bal-form" className="erp-btn-primary">
              {savingInit && <Loader2 className="h-4 w-4 animate-spin" />}
              {savingInit ? 'Recalculating...' : 'Save & Recalculate'}
            </button>
          </>
        }
      >
        <form id="init-bal-form" onSubmit={handleSaveInitialBalance} className="space-y-4 text-xs">
          <p className="rounded-xl bg-slate-50 p-3 text-slate-600">
            This balance is used whenever no previous day exists for this DCM &amp; commodity. Updating it immediately recalculates every subsequent day in the ledger.
          </p>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Initial Opening Stock (kg)</label>
            <input type="number" min="0" step="any" value={initVal} onChange={(e) => setInitVal(e.target.value)} className="erp-input" />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Audit Reason *</label>
            <textarea rows={2} value={initReason} onChange={(e) => setInitReason(e.target.value)} className="erp-input resize-none" placeholder="e.g. Verified physical baseline stock" />
          </div>
        </form>
      </Modal>

      {/* Historical Correction Modal */}
      <Modal
        open={Boolean(corrModal)}
        onClose={() => setCorrModal(null)}
        title="Authorized Historical Stock Correction"
        subtitle={corrModal ? `${corrModal.dcmName} · ${formatDate(corrModal.date)} · ${corrModal.commodityName} (${corrModal.materialType})` : ''}
        footer={
          <>
            <button type="button" disabled={savingCorr} onClick={() => setCorrModal(null)} className="erp-btn-secondary">Cancel</button>
            <button type="submit" disabled={savingCorr} form="corr-form" className="erp-btn-primary">
              {savingCorr && <Loader2 className="h-4 w-4 animate-spin" />}
              {savingCorr ? 'Applying...' : 'Apply & Recalculate Cascade'}
            </button>
          </>
        }
      >
        <form id="corr-form" onSubmit={handleSaveHistoricalCorrection} className="space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Inward (kg)</label>
              <input type="number" min="0" step="any" value={corrForm.inward} onChange={(e) => setCorrForm({ ...corrForm, inward: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Processing (kg)</label>
              <input type="number" min="0" step="any" value={corrForm.processing} onChange={(e) => setCorrForm({ ...corrForm, processing: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Wastage (kg)</label>
              <input type="number" min="0" step="any" value={corrForm.wastage} onChange={(e) => setCorrForm({ ...corrForm, wastage: e.target.value })} className="erp-input" />
            </div>
          </div>
          {corrModal?.materialType === 'SFG' && (
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-violet-200 bg-violet-50 p-3">
              <div>
                <label className="mb-1 block font-semibold text-violet-800">SFG Dispatch (kg)</label>
                <input type="number" min="0" step="any" value={corrForm.sfgDispatchKg} onChange={(e) => setCorrForm({ ...corrForm, sfgDispatchKg: e.target.value })} className="erp-input bg-white" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-violet-800">SFG Dispatch (Bags)</label>
                <input type="number" min="0" step="1" value={corrForm.sfgDispatchBags} onChange={(e) => setCorrForm({ ...corrForm, sfgDispatchBags: e.target.value })} className="erp-input bg-white" />
              </div>
            </div>
          )}
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Mandatory Audit Reason *</label>
            <textarea rows={3} value={corrForm.reason} onChange={(e) => setCorrForm({ ...corrForm, reason: e.target.value })} className="erp-input resize-none" placeholder="Document weighbridge correction or reconciliation note..." />
          </div>
        </form>
      </Modal>
    </div>
  );
}
