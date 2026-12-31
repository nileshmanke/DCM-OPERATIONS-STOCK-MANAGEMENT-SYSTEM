import React, { useState } from 'react';
import { Edit2, Loader2, Package, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { validateCommodityForm } from '../../utils/validators';

export function CommodityManagement() {
  const { currentUser } = useAuth();
  const {
    rmCommodities,
    sfgCommodities,
    ledgerRows,
    addCommodity,
    updateCommodity,
    deleteCommodity,
  } = useAppData();

  const [modalState, setModalState] = useState(null); // { category: 'RM'|'SFG', editing: obj|null }
  const [form, setForm] = useState({ name: '', description: '', avgBagWeightKg: 10, status: 'Active' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { category, item }

  const openAdd = (category) => {
    setForm({ name: '', description: '', avgBagWeightKg: 10, status: 'Active' });
    setErrors({});
    setModalState({ category, editing: null });
  };

  const openEdit = (category, item) => {
    setForm({
      name: item.name,
      description: item.description || '',
      avgBagWeightKg: item.avgBagWeightKg || 10,
      status: item.status || 'Active',
    });
    setErrors({});
    setModalState({ category, editing: item });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    const { category, editing } = modalState;
    const pool = category === 'SFG' ? sfgCommodities : rmCommodities;
    const res = validateCommodityForm(form, pool, editing?.id || null);
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const out = await updateCommodity(category, editing.id, form);
        if (!out.ok) { toast.error(out.error); return; }
        toast.success(`Updated ${category} commodity "${form.name}".`);
      } else {
        const out = await addCommodity(category, form);
        if (!out.ok) { toast.error(out.error); return; }
        toast.success(`Added ${category} commodity "${form.name}".`);
      }
      setModalState(null);
    } finally {
      setSaving(false);
    }
  };

  const usageCount = (category, id) =>
    ledgerRows.filter((r) => r.materialType === category && r.commodityId === id).length;

  const renderPanel = (category, title, subtitle, list, accentCls, badgeCls) => (
    <div className="erp-card overflow-hidden">
      <div className={`flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 ${accentCls}`}>
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${badgeCls}`}>
            <Package className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => openAdd(category)}
          className={category === 'SFG' ? 'erp-btn-navy text-xs py-2' : 'erp-btn-primary text-xs py-2'}
        >
          <Plus className="h-3.5 w-3.5" />
          Add {category} Commodity
        </button>
      </div>

      <div className="divide-y divide-slate-100">
        {list.map((c) => {
          const used = usageCount(category, c.id);
          return (
            <div key={c.id} className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-slate-400">{c.id}</span>
                  <span className="text-sm font-bold text-slate-900">{c.name}</span>
                  <StatusBadge status={c.status} size="xs" />
                  {category === 'SFG' && c.avgBagWeightKg && (
                    <span className="rounded bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                      ~{c.avgBagWeightKg} kg/bag
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {c.description || 'No description'} · <span className="font-medium text-slate-600">{used} ledger row(s)</span>
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(category, c)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ category, item: c })}
                  className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  title="Delete commodity"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Commodity Management"
        subtitle="Raw Material (RM) and Semi-Finished Goods (SFG) commodities are stored and managed independently — never mixed."
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {renderPanel(
          'RM',
          'Raw Materials (RM)',
          'Stored in MongoDB collection rm_commodities · Used exclusively in RM entry dropdowns',
          rmCommodities,
          'bg-blue-50/40',
          'bg-blue-100 text-blue-700'
        )}
        {renderPanel(
          'SFG',
          'Semi-Finished Goods (SFG)',
          'Stored in MongoDB collection sfg_commodities · Used exclusively in SFG dispatch/entry dropdowns',
          sfgCommodities,
          'bg-violet-50/40',
          'bg-violet-100 text-violet-700'
        )}
      </div>

      <Modal
        open={Boolean(modalState)}
        onClose={() => setModalState(null)}
        title={
          modalState?.editing
            ? `Edit ${modalState.category} Commodity (${modalState.editing.id})`
            : `Add New ${modalState?.category || ''} Commodity`
        }
        subtitle={`Changes take effect immediately inside ${modalState?.category} dropdowns without touching the other category.`}
        footer={
          <>
            <button type="button" disabled={saving} onClick={() => setModalState(null)} className="erp-btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} form="comm-form" className="erp-btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : modalState?.editing ? 'Save Changes' : 'Add Commodity'}
            </button>
          </>
        }
      >
        <form id="comm-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Commodity Name *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="erp-input" placeholder={modalState?.category === 'SFG' ? 'e.g. Dehydrated Onion' : 'e.g. Shallots'} />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="erp-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {modalState?.category === 'SFG' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Avg. Bag Weight (kg)</label>
                <input type="number" min="1" step="any" value={form.avgBagWeightKg} onChange={(e) => setForm({ ...form, avgBagWeightKg: e.target.value })} className="erp-input" />
              </div>
            )}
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          const res = await deleteCommodity(deleteTarget.category, deleteTarget.item.id);
          if (!res.ok) toast.error(res.error);
          else toast.success(`Deleted ${deleteTarget.category} commodity "${deleteTarget.item.name}".`);
          setDeleteTarget(null);
        }}
        title={`Delete ${deleteTarget?.category} Commodity?`}
        variant="danger"
        confirmLabel="Delete"
        description={`Remove "${deleteTarget?.item?.name}"? Commodities referenced by historical records cannot be deleted (set Inactive instead).`}
      />
    </div>
  );
}
