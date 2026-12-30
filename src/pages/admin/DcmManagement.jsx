import React, { useMemo, useRef, useState } from 'react';
import {
  Edit2,
  Plus,
  Power,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ExportButtons } from '../../components/common/ExportButtons';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable } from '../../components/tables/DataTable';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { exportRowsToCsv, exportSheetsToExcel } from '../../services/reportService';
import { normalizeText } from '../../utils/formatters';
import { parseCsvText, validateDcmForm } from '../../utils/validators';

export function DcmManagement() {
  const { currentUser } = useAuth();
  const {
    dcms,
    fcs,
    fes,
    fcMap,
    feMap,
    settings,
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
  const [form, setForm] = useState({
    name: '',
    projectName: 'Demo DCM Network',
    cluster: '',
    subCluster: '',
    village: '',
    fcId: fcs[0]?.id || '',
    feId: fes[0]?.id || '',
    status: 'Active',
  });
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  // CSV Import state
  const fileRef = useRef(null);
  const [csvPreview, setCsvPreview] = useState(null); // { rows, uniqueNew, dupes }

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

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      projectName: 'Demo DCM Network',
      cluster: '',
      subCluster: '',
      village: '',
      fcId: fcs[0]?.id || '',
      feId: fes[0]?.id || '',
      status: 'Active',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      name: row.name,
      projectName: row.projectName || 'Demo DCM Network',
      cluster: row.cluster || '',
      subCluster: row.subCluster || '',
      village: row.village || '',
      fcId: row.fcId || '',
      feId: row.feId || '',
      status: row.status || 'Active',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const res = validateDcmForm(form, dcms, editing?.id || null);
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    if (editing) {
      updateDcm(editing.id, form, currentUser);
      toast.success(`Updated DCM "${form.name.trim()}".`);
    } else {
      addDcm(form, currentUser);
      toast.success(`Added DCM "${form.name.trim()}".`);
    }
    setModalOpen(false);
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

  const confirmCsvImport = () => {
    if (!csvPreview) return;
    const res = importDcmsFromCsvRows(csvPreview.rows, currentUser);
    toast.success(
      `Imported ${res.addedCount} new DCMs (${res.skippedDuplicates} duplicates skipped).`
    );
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
            onClick={() => openEdit(r)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            title="Edit DCM"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              toggleDcmStatus(r.id, currentUser);
              toast.success(`${r.name} marked ${r.status === 'Active' ? 'Inactive' : 'Active'}.`);
            }}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700"
            title={r.status === 'Active' ? 'Deactivate' : 'Activate'}
          >
            <Power className="h-4 w-4" />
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
        subtitle={`Managing ${dcms.length} deduplicated collection centres${settings?.seedMeta?.sourceFile ? ` (initial seed: ${settings.seedMeta.sourceFile})` : ''}.`}
        actions={
          <>
            <input ref={fileRef} type="file" accept=".csv" onChange={handleCsvFile} className="hidden" />
            <ExportButtons
              onCsv={() =>
                exportRowsToCsv({
                  rows: filtered,
                  columns: exportCols,
                  filename: 'dcm-master-list.csv',
                })
              }
              onExcel={() =>
                exportSheetsToExcel({
                  filename: 'dcm-master-list.xlsx',
                  sheets: [{ name: 'DCM Master', columns: exportCols, rows: filtered }],
                })
              }
            />
            <button type="button" onClick={() => fileRef.current?.click()} className="erp-btn-secondary">
              <Upload className="h-4 w-4 text-emerald-600" />
              Import CSV
            </button>
            <button type="button" onClick={openAdd} className="erp-btn-primary">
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

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit DCM (${editing.id})` : 'Add New DCM'}
        subtitle="Unique DCM IDs are generated and maintained automatically."
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="erp-btn-secondary">Cancel</button>
            <button type="submit" form="dcm-form" className="erp-btn-primary">
              {editing ? 'Save Changes' : 'Create DCM'}
            </button>
          </>
        }
      >
        <form id="dcm-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">DCM Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="erp-input"
              placeholder="e.g. Bendewadi - Jyoti Shirhare"
            />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Assign FC *</label>
              <select value={form.fcId} onChange={(e) => setForm({ ...form, fcId: e.target.value })} className="erp-input">
                <option value="">Select FC</option>
                {fcs.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
              {errors.fcId && <p className="mt-1 text-xs text-rose-600">{errors.fcId}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Assign FE *</label>
              <select value={form.feId} onChange={(e) => setForm({ ...form, feId: e.target.value })} className="erp-input">
                <option value="">Select FE</option>
                {fes.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
              {errors.feId && <p className="mt-1 text-xs text-rose-600">{errors.feId}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Cluster</label>
              <input type="text" value={form.cluster} onChange={(e) => setForm({ ...form, cluster: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Village</label>
              <input type="text" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="erp-input" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Project Name</label>
              <input type="text" value={form.projectName} onChange={(e) => setForm({ ...form, projectName: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="erp-input">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deleteDcm(deleteTarget.id, currentUser);
          toast.success(`Deleted DCM "${deleteTarget.name}".`);
          setDeleteTarget(null);
        }}
        title="Delete DCM Record?"
        variant="danger"
        confirmLabel="Delete DCM"
        description={
          deleteTarget
            ? `Are you sure you want to permanently remove "${deleteTarget.name}" (${deleteTarget.id}) from the master list? Historical ledger entries remain preserved.`
            : ''
        }
      />

      {/* CSV Import Preview */}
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
