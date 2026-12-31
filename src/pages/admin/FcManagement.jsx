import React, { useMemo, useState } from 'react';
import { Edit2, Loader2, Plus, Power, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable } from '../../components/tables/DataTable';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { validateFcForm } from '../../utils/validators';

export function FcManagement() {
  const { currentUser } = useAuth();
  const { fcs, fes, dcms, addFc, updateFc, toggleFcStatus, deleteFc } = useAppData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', cluster: '', phone: '', email: '', status: 'Active' });
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const rows = useMemo(
    () =>
      fcs.map((fc) => ({
        ...fc,
        dcmCount: dcms.filter((d) => d.fcId === fc.id).length,
        feCount: fes.filter((f) => f.fcId === fc.id).length,
      })),
    [fcs, fes, dcms]
  );

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', cluster: '', phone: '', email: '', status: 'Active' });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (fc) => {
    setEditing(fc);
    setForm({
      name: fc.name,
      cluster: fc.cluster || '',
      phone: fc.phone || '',
      email: fc.email || '',
      status: fc.status || 'Active',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    const res = validateFcForm(form, fcs, editing?.id || null);
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const out = await updateFc(editing.id, form);
        if (!out.ok) { toast.error(out.error); return; }
        toast.success(`Updated FC "${form.name}".`);
      } else {
        const out = await addFc(form);
        if (!out.ok) { toast.error(out.error); return; }
        toast.success(`Added FC "${form.name}".`);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'id', label: 'FC ID', render: (r) => <span className="font-mono text-xs font-semibold text-slate-600">{r.id}</span> },
    { key: 'name', label: 'FC Name', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
    { key: 'cluster', label: 'Cluster / Region', render: (r) => r.cluster || '—' },
    { key: 'email', label: 'Email', render: (r) => r.email || '—' },
    { key: 'dcmCount', label: 'Assigned DCMs', align: 'right', render: (r) => <strong>{r.dcmCount}</strong> },
    { key: 'feCount', label: 'Linked FEs', align: 'right' },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} size="xs" /> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      searchable: false,
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={() => openEdit(r)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Edit FC">
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={togglingId === r.id}
            onClick={async () => {
              setTogglingId(r.id);
              try {
                const out = await toggleFcStatus(r.id);
                if (!out.ok) toast.error(out.error);
                else toast.success(`${r.name} marked ${r.status === 'Active' ? 'Inactive' : 'Active'}.`);
              } finally {
                setTogglingId(null);
              }
            }}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
            title="Toggle Status"
          >
            {togglingId === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />}
          </button>
          <button type="button" onClick={() => setDeleteTarget(r)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Delete FC">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="FC Management"
        subtitle="Manage Field Coordinators overseeing DCM clusters and Field Executives."
        actions={
          <button type="button" onClick={openAdd} className="erp-btn-primary">
            <Plus className="h-4 w-4" />
            Add FC
          </button>
        }
      />

      <DataTable data={rows} columns={columns} searchPlaceholder="Search FC name or cluster..." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit FC (${editing.id})` : 'Add New Field Coordinator'}
        footer={
          <>
            <button type="button" disabled={saving} onClick={() => setModalOpen(false)} className="erp-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} form="fc-form" className="erp-btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create FC'}
            </button>
          </>
        }
      >
        <form id="fc-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">FC Name *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="erp-input" />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Cluster / Region</label>
              <input type="text" value={form.cluster} onChange={(e) => setForm({ ...form, cluster: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="erp-input">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="erp-input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
              <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="erp-input" />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          const res = await deleteFc(deleteTarget.id);
          if (!res.ok) toast.error(res.error);
          else toast.success(`Deleted FC "${deleteTarget.name}".`);
          setDeleteTarget(null);
        }}
        title="Delete Field Coordinator?"
        variant="danger"
        confirmLabel="Delete FC"
        description={`Delete "${deleteTarget?.name}"? FCs with assigned DCMs cannot be deleted until reassigned.`}
      />
    </div>
  );
}
