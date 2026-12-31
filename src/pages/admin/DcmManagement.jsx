import React, { useMemo, useRef, useState } from 'react';
import { Edit2, Loader2, Plus, Power, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ExportButtons } from '../../components/common/ExportButtons';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AddDcmModal } from '../../components/forms/AddDcmModal';
import { DataTable } from '../../components/tables/DataTable';
import { useAppData } from '../../context/AppDataContext';
import { exportRowsToCsv, exportSheetsToExcel } from '../../services/reportService';
import { normalizeText } from '../../utils/formatters';
import { parseCsvText } from '../../utils/validators';

export function DcmManagement() {
  const {
    dcms,
    fcs,
    fes,
    fcMap,
    feMap,
    rmCommodities,
    addDcm,
    updateDcm,
    toggleDcmStatus,
    deleteDcm,
    importDcmsFromCsvRows,
  } = useAppData();

  const [fcFilter, setFcFilter] = useState('ALL');
  const [feFilter, setFeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const fileRef = useRef(null);
  const [csvPreview, setCsvPreview] = useState(null);

  const filtered = useMemo(() => {
    return dcms
      .filter((d) => (fcFilter === 'ALL' ? true : d.fcId === fcFilter))
      .filter((d) => (feFilter === 'ALL' ? true : d.feId === feFilter))
      .filter((d) => (statusFilter === 'ALL' ? true : d.status === statusFilter))
      .map((d) => ({
        ...d,
        fcName: fcMap.get(d.fcId)?.name || 'Unassigned',
        feName: feMap.get(d.feId)?.name || 'Unassigned',
      }));
  }, [dcms, fcFilter, feFilter, statusFilter, fcMap, feMap]);

  const handleSaveDcm = async (payload) => {
    if (editing) {
      const res = await updateDcm(editing.id, payload);
      if (res.ok) toast.success(`Updated DCM "${payload.name}".`);
      else toast.error(res.error);
      return res;
    }
    const res = await addDcm(payload);
    if (res.ok) toast.success(`Added DCM "${payload.name}" (${res.dcm?.id}).`);
    else toast.error(res.error);
    return res;
  };

  const handleCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const { rows } = parseCsvText(String(ev.target?.result || ''));
      if (!rows.length) {
        toast.error('CSV file appears empty or missing header row.');
        return;
      }
      const existingSet = new Set(dcms.map((d) => normalizeText(d.name)));
      const seenInFile = new Set();
      let uniqueNew = 0;
      let dupes = 0;
      for (const r of rows) {
        const n = normalizeText(r['DCM Name'] || r['dcm_name'] || r['Name'] || r['name']);
        if (!n) continue;
        if (existingSet.has(n) || seenInFile.has(n)) dupes += 1;
        else {
          seenInFile.add(n);
          uniqueNew += 1;
        }
      }
      setCsvPreview({ filename: file.name, rows, uniqueNew, dupes });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmCsvImport = async () => {
    if (!csvPreview) return;
    const res = await importDcmsFromCsvRows(csvPreview.rows);
    if (!res.ok) {
      toast.error(res.error || 'CSV import failed.');
    } else {
      toast.success(`Imported ${res.addedCount} new DCMs (${res.skippedDuplicates} duplicates skipped).`);
    }
    setCsvPreview(null);
  };

  const exportCols = [
    { key: 'id', label: 'DCM ID' },
    { key: 'name', label: 'DCM Name' },
    { key: 'fcName', label: 'FC Name' },
    { key: 'feName', label: 'Assigned FE' },
    { key: 'cluster', label: 'Cluster' },
    { key: 'subCluster', label: 'Sub-Cluster' },
    { key: 'village', label: 'Village' },
    { key: 'status', label: 'Status' },
  ];

  const columns = [
    { key: 'id', label: 'DCM ID', render: (r) => <span className="font-mono text-xs font-semibold text-slate-600">{r.id}</span> },
    {
      key: 'name',
      label: 'DCM Name',
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.name}</p>
          {(r.cluster || r.village) && (
            <p className="text-[11px] text-slate-400">
              {[r.cluster, r.village].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
      ),
    },
    { key: 'fcName', label: 'FC Name' },
    { key: 'feName', label: 'Assigned FE' },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} size="xs" /> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      searchable: false,
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setEditing(r);
              setModalOpen(true);
            }}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            title="Edit DCM"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={togglingId === r.id}
            onClick={async () => {
              setTogglingId(r.id);
              try {
                const res = await toggleDcmStatus(r.id);
                if (res.ok) toast.success(`${r.name} marked ${res.dcm?.status || (r.status === 'Active' ? 'Inactive' : 'Active')}.`);
                else toast.error(res.error);
              } finally {
                setTogglingId(null);
              }
            }}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
            title={r.status === 'Active' ? 'Deactivate' : 'Activate'}
          >
            {togglingId === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
            title="Delete DCM"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="DCM Master Management"
        subtitle={`Managing ${dcms.length} deduplicated collection centres synced with MongoDB Atlas.`}
        actions={
          <>
            <input ref={fileRef} type="file" accept=".csv" onChange={handleCsvFile} className="hidden" />
            <ExportButtons
              onCsv={() => exportRowsToCsv({ rows: filtered, columns: exportCols, filename: 'dcm-master-list.csv' })}
              onExcel={() => exportSheetsToExcel({ filename: 'dcm-master-list.xlsx', sheets: [{ name: 'DCM Master', columns: exportCols, rows: filtered }] })}
            />
            <button type="button" onClick={() => fileRef.current?.click()} className="erp-btn-secondary">
              <Upload className="h-4 w-4 text-emerald-600" />
              Import CSV
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="erp-btn-primary"
            >
              <Plus className="h-4 w-4" />
              Add DCM
            </button>
          </>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        defaultSortKey="id"
        searchPlaceholder="Search DCM ID, name, cluster, village..."
        toolbarLeft={
          <div className="flex flex-wrap items-center gap-2">
            <select value={fcFilter} onChange={(e) => setFcFilter(e.target.value)} className="erp-input w-auto py-1.5 text-xs">
              <option value="ALL">All FCs</option>
              {fcs.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <select value={feFilter} onChange={(e) => setFeFilter(e.target.value)} className="erp-input w-auto py-1.5 text-xs">
              <option value="ALL">All FEs</option>
              {fes.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="erp-input w-auto py-1.5 text-xs">
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        }
      />

      <AddDcmModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveDcm}
        editing={editing}
        isAdmin
        dcms={dcms}
        fcs={fcs}
        fes={fes}
        rmCommodities={rmCommodities}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          const res = await deleteDcm(deleteTarget.id);
          if (res.ok) toast.success(`Deleted DCM "${deleteTarget.name}".`);
          else toast.error(res.error);
          setDeleteTarget(null);
        }}
        title="Delete DCM Record?"
        variant="danger"
        confirmLabel="Delete DCM"
        description={
          deleteTarget
            ? `Are you sure you want to permanently remove "${deleteTarget.name}" (${deleteTarget.id}) from MongoDB Atlas?`
            : ''
        }
      />

      <ConfirmDialog
        open={Boolean(csvPreview)}
        onClose={() => setCsvPreview(null)}
        onConfirm={confirmCsvImport}
        title="Confirm DCM CSV Import"
        confirmLabel={`Import ${csvPreview?.uniqueNew || 0} New DCMs`}
        description={
          csvPreview
            ? `Parsed ${csvPreview.rows.length} row(s) from "${csvPreview.filename}". Deduplication detected ${csvPreview.uniqueNew} brand new DCM(s) and ${csvPreview.dupes} duplicate(s) that will be skipped.`
            : ''
        }
      />
    </div>
  );
}
