import React, { useMemo, useState } from 'react';
import { Edit2, Loader2, Plus, Power } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable } from '../../components/tables/DataTable';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { validateFeForm } from '../../utils/validators';

export function FeManagement() {
  const { currentUser } = useAuth();
  const { fes, users, fcs, dcms, dailySubmissions, fcMap, addFe, updateFe, toggleFeStatus } = useAppData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    username: '',
    password: '',
    fcId: fcs[0]?.id || '',
    email: '',
    phone: '',
    status: 'Active',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const rows = useMemo(() => {
    return fes.map((fe) => ({
      ...fe,
      fcName: fe.fcId ? fcMap.get(fe.fcId)?.name || '—' : '—',
      dcmCount: dcms.filter((d) => d.feId === fe.id && d.status === 'Active').length,
      submissionCount: dailySubmissions.filter(
        (s) => s.feId === fe.id && (s.status === 'Submitted' || s.status === 'Resubmitted')
      ).length,
    }));
  }, [fes, dcms, dailySubmissions, fcMap]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      username: '',
      password: '',
      fcId: fcs[0]?.id || '',
      email: '',
      phone: '',
      status: 'Active',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (fe) => {
    setEditing(fe);
    setForm({
      name: fe.name,
      username: fe.username,
      password: '',
      fcId: fe.fcId || '',
      email: fe.email || '',
      phone: fe.phone || '',
      status: fe.status || 'Active',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    const res = validateFeForm(form, users, fes, editing?.id || null);
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const out = await updateFe(editing.id, form);
        if (!out.ok) { toast.error(out.error); return; }
        toast.success(`Updated FE account "${form.name}".`);
      } else {
        const out = await addFe(form);
        if (!out.ok) { toast.error(out.error); return; }
        toast.success(`Created FE account "${form.username}" (${form.name}).`);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'id', label: 'FE ID', render: (r) => <span className="font-mono text-xs font-semibold text-slate-600">{r.id}</span> },
    {
      key: 'name',
      label: 'FE Name',
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.name}</p>
          <p className="text-[11px] text-slate-400">{r.email || r.phone || 'No contact added'}</p>
        </div>
      ),
    },
    { key: 'username', label: 'Username', render: (r) => <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-800">{r.username}</span> },
    { key: 'fcName', label: 'Default FC' },
    { key: 'dcmCount', label: 'Assigned DCMs', align: 'right', render: (r) => <strong>{r.dcmCount}</strong> },
    { key: 'submissionCount', label: 'Submitted Reports', align: 'right' },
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
            title="Edit / Reset Password"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={togglingId === r.id}
            onClick={async () => {
              setTogglingId(r.id);
              try {
                const out = await toggleFeStatus(r.id);
                if (!out.ok) toast.error(out.error);
                else toast.success(`${r.name} account ${r.status === 'Active' ? 'deactivated' : 'activated'}.`);
              } finally {
                setTogglingId(null);
              }
            }}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
            title={r.status === 'Active' ? 'Deactivate Account' : 'Activate Account'}
          >
            {togglingId === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="FE Account Management"
        subtitle="Create, edit, reset passwords, and activate or deactivate Field Executive accounts."
        actions={
          <button type="button" onClick={openAdd} className="erp-btn-primary">
            <Plus className="h-4 w-4" />
            Add FE Account
          </button>
        }
      />

      <DataTable data={rows} columns={columns} searchPlaceholder="Search FE name or username..." />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit FE Account (${editing.id})` : 'Create Field Executive Account'}
        subtitle="Passwords are hashed with bcrypt and stored securely in MongoDB Atlas."
        footer={
          <>
            <button type="button" disabled={saving} onClick={() => setModalOpen(false)} className="erp-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} form="fe-form" className="erp-btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Account'}
            </button>
          </>
        }
      >
        <form id="fe-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="erp-input" />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Login Username *</label>
              <input type="text" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="erp-input" placeholder="e.g. fe5" />
              {errors.username && <p className="mt-1 text-xs text-rose-600">{errors.username}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                {editing ? 'New Password (optional)' : 'Password *'}
              </label>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="erp-input" placeholder={editing ? 'Leave blank to keep' : 'Min 6 chars'} />
              {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Default FC</label>
              <select value={form.fcId} onChange={(e) => setForm({ ...form, fcId: e.target.value })} className="erp-input">
                <option value="">None</option>
                {fcs.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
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
    </div>
  );
}
