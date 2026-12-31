import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Loader2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { validateDcmForm } from '../../utils/validators';

const EMPTY_LIST = [];

export function AddDcmModal({
  open,
  onClose,
  onSubmit,
  editing = null,
  isAdmin = false,
  currentFe = null,
  dcms = EMPTY_LIST,
  fcs = EMPTY_LIST,
  fes = EMPTY_LIST,
  rmCommodities = EMPTY_LIST,
}) {
  const activeRm = useMemo(
    () => rmCommodities.filter((c) => c.status === 'Active'),
    [rmCommodities]
  );
  const defaultRmId = activeRm[0]?.id || 'RM001';

  const [form, setForm] = useState({
    name: '',
    projectName: 'Demo DCM Network',
    cluster: '',
    subCluster: '',
    village: '',
    fcId: '',
    feId: '',
    status: 'Active',
    initialOpeningStock: '0',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Only initialize form once per modal open / target DCM ID change (avoids resetting on re-renders)
  const initKeyRef = useRef('');
  useEffect(() => {
    if (!open) {
      initKeyRef.current = '';
      return;
    }
    const key = `${editing?.id || 'NEW'}|${isAdmin ? 'A' : currentFe?.id || 'F'}`;
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;

    if (editing) {
      setForm({
        name: editing.name || '',
        projectName: editing.projectName || 'Demo DCM Network',
        cluster: editing.cluster || '',
        subCluster: editing.subCluster || '',
        village: editing.village || '',
        fcId: editing.fcId || fcs[0]?.id || '',
        feId: editing.feId || currentFe?.id || fes[0]?.id || '',
        status: editing.status || 'Active',
        initialOpeningStock: String(editing.initialOpeningBalances?.[defaultRmId] ?? 0),
      });
    } else {
      setForm({
        name: '',
        projectName: 'Demo DCM Network',
        cluster: '',
        subCluster: '',
        village: '',
        fcId: currentFe?.fcId || fcs[0]?.id || '',
        feId: isAdmin ? fes[0]?.id || '' : currentFe?.id || '',
        status: 'Active',
        initialOpeningStock: '0',
      });
    }
    setErrors({});
    setSaving(false);
  }, [open, editing, isAdmin, currentFe, fcs, fes, defaultRmId]);

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const check = validateDcmForm(form, dcms, editing?.id || null);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    const initQty = Math.max(0, Number(form.initialOpeningStock) || 0);
    setSaving(true);
    const res = await onSubmit({
      name: form.name.trim(),
      projectName: form.projectName.trim() || 'Demo DCM Network',
      cluster: form.cluster.trim(),
      subCluster: form.subCluster.trim(),
      village: form.village.trim(),
      fcId: form.fcId,
      feId: isAdmin ? form.feId : currentFe?.id || form.feId,
      status: isAdmin ? form.status : 'Active',
      initialOpeningBalances: {
        ...(editing?.initialOpeningBalances || {}),
        [defaultRmId]: initQty,
      },
    });
    setSaving(false);
    if (res?.ok !== false) {
      onClose?.();
    } else if (res?.error) {
      setErrors({ name: res.error });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? `Edit DCM (${editing.id})` : 'Add New DCM Centre'}
      subtitle={
        isAdmin
          ? 'Unique DCM IDs are generated automatically and saved to MongoDB Atlas.'
          : `New DCM will be saved to MongoDB Atlas and assigned to ${currentFe?.name || 'your account'}.`
      }
      footer={
        <>
          <button type="button" onClick={onClose} className="erp-btn-secondary" disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="shared-dcm-form" className="erp-btn-primary" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Building2 className="h-4 w-4" />}
            {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add DCM'}
          </button>
        </>
      }
    >
      <form id="shared-dcm-form" onSubmit={handleFormSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">DCM Name *</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => {
              setForm({ ...form, name: e.target.value });
              if (errors.name) setErrors({ ...errors, name: '' });
            }}
            className="erp-input"
            placeholder="e.g. Dummy DCM 101 - Maple Grove"
          />
          {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Assign FC *</label>
            <select
              value={form.fcId}
              onChange={(e) => setForm({ ...form, fcId: e.target.value })}
              className="erp-input"
            >
              <option value="">Select FC</option>
              {fcs.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            {errors.fcId && <p className="mt-1 text-xs text-rose-600">{errors.fcId}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Assigned FE *</label>
            {isAdmin ? (
              <select
                value={form.feId}
                onChange={(e) => setForm({ ...form, feId: e.target.value })}
                className="erp-input"
              >
                <option value="">Select FE</option>
                {fes.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} (@{f.username})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                disabled
                value={currentFe ? `${currentFe.name} (@${currentFe.username})` : 'Current FE'}
                className="erp-input"
              />
            )}
            {errors.feId && <p className="mt-1 text-xs text-rose-600">{errors.feId}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Cluster / Zone</label>
            <input
              type="text"
              value={form.cluster}
              onChange={(e) => setForm({ ...form, cluster: e.target.value })}
              className="erp-input"
              placeholder="e.g. North Cluster"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Village / Area</label>
            <input
              type="text"
              value={form.village}
              onChange={(e) => setForm({ ...form, village: e.target.value })}
              className="erp-input"
              placeholder="e.g. Demo Village 101"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Initial Opening Stock — {activeRm[0]?.name || 'Onion'} (kg)
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={form.initialOpeningStock}
              onChange={(e) => setForm({ ...form, initialOpeningStock: e.target.value })}
              className="erp-input"
            />
          </div>
          {isAdmin ? (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="erp-input"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Sub-Cluster</label>
              <input
                type="text"
                value={form.subCluster}
                onChange={(e) => setForm({ ...form, subCluster: e.target.value })}
                className="erp-input"
                placeholder="e.g. Sector A"
              />
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
