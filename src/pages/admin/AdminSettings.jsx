import React, { useState } from 'react';
import { History, KeyRound, Loader2, Save, Settings as SettingsIcon } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable } from '../../components/tables/DataTable';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../utils/formatters';

export function AdminSettings() {
  const { currentUser } = useAuth();
  const { settings, auditLogs, updateSettings, updateUserProfile } = useAppData();

  const [appName, setAppName] = useState(settings?.appName || '');
  const [organization, setOrganization] = useState(settings?.organization || '');
  const [allowNegativeStock, setAllowNegativeStock] = useState(Boolean(settings?.allowNegativeStock));
  const [autoSaveDelayMs, setAutoSaveDelayMs] = useState(settings?.autoSaveDelayMs || 600);

  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [cfmPw, setCfmPw] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (savingSettings) return;
    setSavingSettings(true);
    try {
      const res = await updateSettings({
        appName: appName.trim() || 'S4S DCM Operations & Stock Management',
        organization: organization.trim() || 'Demo DCM Network',
        allowNegativeStock,
        autoSaveDelayMs: Math.max(250, Math.min(5000, Number(autoSaveDelayMs) || 600)),
      });
      if (res.ok) toast.success('Application settings saved.');
      else toast.error(res.error || 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (savingPwd) return;
    if (!curPw) {
      toast.error('Enter your current password.');
      return;
    }
    if (newPw.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (newPw !== cfmPw) {
      toast.error('Password confirmation does not match.');
      return;
    }
    setSavingPwd(true);
    try {
      const res = await updateUserProfile(currentUser.id, {
        currentPassword: curPw,
        newPassword: newPw,
      });
      if (!res.ok) {
        toast.error(res.error || 'Failed to update password.');
        return;
      }
      setCurPw('');
      setNewPw('');
      setCfmPw('');
      toast.success('Administrator password updated.');
    } finally {
      setSavingPwd(false);
    }
  };

  const auditCols = [
    { key: 'timestamp', label: 'Time', render: (r) => <span className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(r.timestamp)}</span> },
    { key: 'actorName', label: 'Actor', render: (r) => <span className="font-semibold text-slate-900">{r.actorName}</span> },
    { key: 'action', label: 'Action', render: (r) => <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">{r.action}</span> },
    { key: 'targetLabel', label: 'Target', render: (r) => r.targetLabel || '—' },
    { key: 'details', label: 'Details', render: (r) => <span className="text-xs text-slate-600">{r.details}</span> },
    { key: 'reason', label: 'Reason', render: (r) => <span className="text-xs text-amber-800">{r.reason || '—'}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Audit Trail"
        subtitle="Configure system rules, Local Storage architecture notes, Admin security, and inspect full audit history."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={handleSaveSettings} className="erp-card p-6 space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <SettingsIcon className="h-4 w-4 text-emerald-600" />
            Operational Preferences
          </h3>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Application Title</label>
            <input type="text" value={appName} onChange={(e) => setAppName(e.target.value)} className="erp-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Organization / Network</label>
            <input type="text" value={organization} onChange={(e) => setOrganization(e.target.value)} className="erp-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">FE Draft Auto-Save Delay (ms)</label>
            <input type="number" min="250" max="5000" step="50" value={autoSaveDelayMs} onChange={(e) => setAutoSaveDelayMs(e.target.value)} className="erp-input" />
          </div>
          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={allowNegativeStock}
              onChange={(e) => setAllowNegativeStock(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>
              <strong className="text-slate-900">Allow Negative Closing Stock (Not Recommended)</strong>
              <span className="mt-0.5 block text-slate-500">
                Keep disabled to strictly enforce Processing + Wastage ≤ Available Stock across FE entry and historical corrections.
              </span>
            </span>
          </label>
          <div className="flex justify-end">
            <button type="submit" disabled={savingSettings} className="erp-btn-primary">
              {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {savingSettings ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>

        <div className="space-y-6">
          <form onSubmit={handleChangePassword} className="erp-card p-6 space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <KeyRound className="h-4 w-4 text-emerald-600" />
              Change Admin Password
            </h3>
            <input type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} placeholder="Current password" className="erp-input" />
            <div className="grid grid-cols-2 gap-3">
              <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="New password (min 6 chars)" className="erp-input" />
              <input type="password" value={cfmPw} onChange={(e) => setCfmPw(e.target.value)} placeholder="Confirm new password" className="erp-input" />
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={savingPwd} className="erp-btn-navy">
                {savingPwd && <Loader2 className="h-4 w-4 animate-spin" />}
                {savingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>

          <div className="erp-card p-5 text-xs text-slate-600 space-y-1.5 bg-slate-50/70">
            <p className="font-bold text-slate-900">Architecture Note</p>
            <p>
              All data is persisted in <strong>MongoDB Atlas</strong> through the unified Vercel Serverless API (<code>api/index.js</code>) using Mongoose models, bcrypt-hashed passwords, and HttpOnly JWT session cookies — no browser Local Storage is used for data storage.
            </p>
          </div>
        </div>
      </div>

      {/* Full Audit Log */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <History className="h-4 w-4 text-emerald-600" />
          System Audit Log ({auditLogs.length} events)
        </h3>
        <DataTable
          data={auditLogs}
          columns={auditCols}
          defaultSortKey="timestamp"
          defaultSortDir="desc"
          searchPlaceholder="Search actor, action, target, reason..."
        />
      </div>
    </div>
  );
}
