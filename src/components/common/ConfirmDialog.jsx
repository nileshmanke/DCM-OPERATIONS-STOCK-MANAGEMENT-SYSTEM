import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, LockOpen } from 'lucide-react';
import { Modal } from './Modal';

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary', // 'primary' | 'danger' | 'warning'
  requireReason = false,
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Please provide a clear reason for audit history...',
  children,
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setReason('');
      setError('');
      setBusy(false);
    }
  }, [open]);

  const handleConfirm = async () => {
    if (busy) return;
    if (requireReason && !reason.trim()) {
      setError(`${reasonLabel} is required.`);
      return;
    }
    setBusy(true);
    try {
      await onConfirm?.(reason.trim());
    } finally {
      setBusy(false);
    }
  };

  const iconCfg =
    variant === 'danger'
      ? { bg: 'bg-rose-500/15 text-rose-600 border border-rose-300/40', Icon: AlertTriangle, btn: 'erp-btn-danger' }
      : variant === 'warning'
        ? { bg: 'bg-amber-500/15 text-amber-700 border border-amber-300/40', Icon: LockOpen, btn: 'inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-amber-400 to-amber-600 px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(217,119,6,0.5),inset_0_1px_0_rgba(255,255,255,0.4)] hover:brightness-105 transition-all active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-55' }
        : { bg: 'bg-emerald-500/15 text-emerald-700 border border-emerald-300/40', Icon: CheckCircle2, btn: 'erp-btn-primary' };

  const Icon = iconCfg.Icon;

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      size="md"
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy} className="erp-btn-secondary">
            {cancelLabel}
          </button>
          <button type="button" onClick={handleConfirm} disabled={busy} className={iconCfg.btn}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-4">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconCfg.bg}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          {description && (
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{description}</p>
          )}
          {children && <div className="mt-3">{children}</div>}
          {requireReason && (
            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                {reasonLabel} <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                disabled={busy}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError('');
                }}
                placeholder={reasonPlaceholder}
                className="erp-input resize-none"
              />
              {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
