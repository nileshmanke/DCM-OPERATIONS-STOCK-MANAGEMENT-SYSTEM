import React, { useState } from 'react';
import { History, Lock, LockOpen, Printer } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { summarizeEntries } from '../../utils/calculations';
import { formatBags, formatDate, formatDateTime, formatKg, formatNumber } from '../../utils/formatters';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';

export function SubmissionReviewModal({ open, onClose, submission, isAdmin = false, onRequestUnlock }) {
  const { dcmMap, fcMap, rmMap, sfgMap } = useAppData();
  const [tab, setTab] = useState('current'); // 'current' | 'original' | 'history'

  if (!submission) return null;

  const hasOriginalDiff =
    submission.originalSnapshot &&
    submission.version > 1;

  const entriesToDisplay =
    tab === 'original' && submission.originalSnapshot
      ? submission.originalSnapshot.entries || []
      : submission.entries || [];

  const summary = summarizeEntries(entriesToDisplay);

  const getCommName = (e) =>
    e.materialType === 'SFG'
      ? sfgMap.get(e.commodityId)?.name || e.commodityId
      : rmMap.get(e.commodityId)?.name || e.commodityId;

  return (
    <Modal
      open={open}
      onClose={() => {
        setTab('current');
        onClose?.();
      }}
      size="2xl"
      title={`Daily Report — ${submission.feName} (${formatDate(submission.date)})`}
      subtitle={`Submission ID: ${submission.id} · Version ${submission.version} · Submitted ${formatDateTime(submission.submittedAt)}`}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <StatusBadge
              status={submission.locked ? submission.status : 'Unlocked'}
              label={submission.locked ? `${submission.status} & Locked` : 'Unlocked for Correction'}
            />
            {submission.unlockedBy && (
              <span className="text-xs text-slate-500">
                Last unlocked by <strong>{submission.unlockedBy}</strong> on {formatDateTime(submission.unlockedAt)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => window.print()} className="erp-btn-secondary">
              <Printer className="h-4 w-4" />
              Print
            </button>
            {isAdmin && submission.locked && (
              <button
                type="button"
                onClick={() => onRequestUnlock?.(submission)}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                <LockOpen className="h-4 w-4" />
                Unlock Report
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTab('current');
                onClose?.();
              }}
              className="erp-btn-navy"
            >
              Close
            </button>
          </div>
        </div>
      }
    >
      {/* Tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3">
        <button
          type="button"
          onClick={() => setTab('current')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            tab === 'current'
              ? 'bg-navy-900 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Latest Data (v{submission.version})
        </button>
        {hasOriginalDiff && (
          <button
            type="button"
            onClick={() => setTab('original')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'original'
                ? 'bg-navy-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Original Snapshot (v1)
          </button>
        )}
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            tab === 'history'
              ? 'bg-navy-900 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <History className="h-3.5 w-3.5" />
          Audit &amp; Revision History ({(submission.history?.length || 0) || 1})
        </button>
      </div>

      {submission.unlockReason && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-900">
          <strong>Latest Unlock Reason:</strong> {submission.unlockReason}
        </div>
      )}

      {tab === 'history' ? (
        <div className="space-y-3">
          {(submission.history?.length
            ? submission.history
            : [
                {
                  version: submission.version || 1,
                  action: 'Submitted',
                  timestamp: submission.submittedAt,
                  actor: submission.submittedBy,
                  reason: submission.notes || 'Initial submission',
                  summary: submission.summary,
                },
              ]
          ).map((h, i) => (
            <div
              key={`${h.version}-${i}`}
              className="flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-5 items-center rounded bg-navy-900 px-2 font-bold text-white">
                    v{h.version}
                  </span>
                  <span className="font-bold text-slate-900">{h.action}</span>
                  <span className="text-slate-500">by {h.actor}</span>
                </div>
                {h.reason && (
                  <p className="mt-1 text-slate-600">
                    <strong>Note / Reason:</strong> {h.reason}
                  </p>
                )}
              </div>
              <div className="text-left text-slate-500 sm:text-right">
                <p className="font-medium text-slate-700">{formatDateTime(h.timestamp)}</p>
                {h.summary && (
                  <p className="mt-0.5 tabular-nums">
                    Inward {formatKg(h.summary.rmInward)} · Proc {formatKg(h.summary.rmProcessing)} · SFG{' '}
                    {formatKg(h.summary.sfgDispatchKg)}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'DCMs', value: summary.dcmCount },
              { label: 'RM Inward', value: formatKg(summary.rmInward) },
              { label: 'RM Processing', value: formatKg(summary.rmProcessing) },
              { label: 'RM Wastage', value: formatKg(summary.rmWastage) },
              { label: 'RM Closing', value: formatKg(summary.rmClosing) },
              {
                label: 'SFG Dispatch',
                value: `${formatKg(summary.sfgDispatchKg)} (${formatBags(summary.sfgDispatchBags)} bags)`,
              },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  {k.label}
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">{k.value}</p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="border-b border-slate-200 px-3 py-2.5">DCM Name</th>
                  <th className="border-b border-slate-200 px-3 py-2.5">FC</th>
                  <th className="border-b border-slate-200 px-3 py-2.5">Type</th>
                  <th className="border-b border-slate-200 px-3 py-2.5">Commodity</th>
                  <th className="border-b border-slate-200 px-3 py-2.5 text-right">Opening</th>
                  <th className="border-b border-slate-200 px-3 py-2.5 text-right">Inward</th>
                  <th className="border-b border-slate-200 px-3 py-2.5 text-right">Processing</th>
                  <th className="border-b border-slate-200 px-3 py-2.5 text-right">Wastage</th>
                  <th className="border-b border-slate-200 px-3 py-2.5 text-right">Closing</th>
                  <th className="border-b border-slate-200 px-3 py-2.5 text-right">SFG (kg)</th>
                  <th className="border-b border-slate-200 px-3 py-2.5 text-right">Bags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {entriesToDisplay.map((e, idx) => (
                  <tr key={e.id || idx} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium text-slate-900">
                      {dcmMap.get(e.dcmId)?.name || e.dcmId}
                    </td>
                    <td className="px-3 py-2 text-slate-600">
                      {fcMap.get(e.fcId || dcmMap.get(e.dcmId)?.fcId)?.name || '—'}
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge status={e.materialType} size="xs" />
                    </td>
                    <td className="px-3 py-2 text-slate-700">{getCommName(e)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(e.openingStock)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-emerald-700 font-medium">
                      {formatNumber(e.inward)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(e.processing)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-rose-600">{formatNumber(e.wastage)}</td>
                    <td className="px-3 py-2 text-right tabular-nums font-bold text-slate-900">
                      {formatNumber(e.closingStock)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-violet-700 font-medium">
                      {e.materialType === 'SFG' ? formatNumber(e.sfgDispatchKg) : '—'}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {e.materialType === 'SFG' ? formatBags(e.sfgDispatchBags) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {submission.locked && (
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              <span>This submission is locked on the FE side. Only Admin can unlock it with an audit reason.</span>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
