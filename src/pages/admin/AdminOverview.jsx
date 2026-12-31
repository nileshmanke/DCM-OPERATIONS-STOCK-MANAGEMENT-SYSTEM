import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Building2,
  CalendarDays,
  Cog,
  FileCheck2,
  PackagePlus,
  Sparkles,
  Trash2,
  Truck,
  Users,
  Warehouse,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { KpiCard } from '../../components/common/KpiCard';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SubmissionReviewModal } from '../../components/forms/SubmissionReviewModal';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  buildCommodityBreakdown,
  buildFeMonitoringForDate,
} from '../../services/reportService';
import { summarizeEntries } from '../../utils/calculations';
import {
  formatBags,
  formatDate,
  formatDateTime,
  formatKg,
  getTodayISO,
} from '../../utils/formatters';

export function AdminOverview() {
  const { currentUser } = useAuth();
  const {
    dcms,
    fes,
    enrichedLedgerRows,
    dailySubmissions,
    dailyDrafts,
    auditLogs,
    dateBounds,
    unlockSubmission,
  } = useAppData();

  const today = getTodayISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [inspectSub, setInspectSub] = useState(null);
  const [unlockTarget, setUnlockTarget] = useState(null);

  const dateRows = useMemo(
    () => enrichedLedgerRows.filter((r) => r.date === selectedDate),
    [enrichedLedgerRows, selectedDate]
  );

  const dateSummary = useMemo(() => summarizeEntries(dateRows), [dateRows]);

  const feMonitoring = useMemo(
    () =>
      buildFeMonitoringForDate({
        date: selectedDate,
        fes,
        dcms,
        submissions: dailySubmissions,
        drafts: dailyDrafts,
        ledgerRows: enrichedLedgerRows,
      }),
    [selectedDate, fes, dcms, dailySubmissions, dailyDrafts, enrichedLedgerRows]
  );

  const commoditySummary = useMemo(
    () => buildCommodityBreakdown(dateRows),
    [dateRows]
  );

  const totalActiveDcms = useMemo(
    () => dcms.filter((d) => d.status === 'Active').length,
    [dcms]
  );
  const totalCompletedDcms = feMonitoring.reduce((a, f) => a + f.completedCount, 0);
  const totalPendingDcms = Math.max(0, totalActiveDcms - totalCompletedDcms);
  const submittedOnDate = feMonitoring.filter(
    (f) => f.submissionStatus === 'Submitted' || f.submissionStatus === 'Resubmitted'
  ).length;
  const draftOnDate = feMonitoring.filter((f) => f.submissionStatus === 'Draft').length;
  const totalSubmittedReportsAll = useMemo(
    () =>
      dailySubmissions.filter(
        (s) => s.status === 'Submitted' || s.status === 'Resubmitted'
      ).length,
    [dailySubmissions]
  );

  const handleConfirmUnlock = async (reason) => {
    if (!unlockTarget) return;
    const res = await unlockSubmission(unlockTarget.id, reason);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Unlocked ${unlockTarget.feName}'s report for ${formatDate(unlockTarget.date)}.`);
    setUnlockTarget(null);
    setInspectSub(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Command Centre"
        subtitle={`Real-time DCM operations overview across all Field Executives & Collection Centres.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
              <CalendarDays className="h-4 w-4 text-emerald-600" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="text-xs font-bold text-slate-900 focus:outline-none"
              />
            </div>
            {dateBounds.maxDate && selectedDate !== dateBounds.maxDate && (
              <button
                type="button"
                onClick={() => setSelectedDate(dateBounds.maxDate)}
                className="erp-btn-secondary px-3 py-2 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                Latest Active ({formatDate(dateBounds.maxDate)})
              </button>
            )}
          </div>
        }
      />

      {dateRows.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-900">
          {dateBounds.maxDate ? (
            <>
              <span>
                No entries recorded yet for <strong>{formatDate(selectedDate)}</strong>. Recorded data is available from{' '}
                <strong>{formatDate(dateBounds.minDate)}</strong> to <strong>{formatDate(dateBounds.maxDate)}</strong>.
              </span>
              <button
                type="button"
                onClick={() => setSelectedDate(dateBounds.maxDate)}
                className="rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700"
              >
                Jump to {formatDate(dateBounds.maxDate)}
              </button>
            </>
          ) : (
            <span>
              Fresh workspace ready — all <strong>{dcms.length}</strong> unique dummy DCMs start at zero entries. Sign in as <strong>fe1</strong> (<code>FE@123</code>) to submit day-wise entries for any date.
            </span>
          )}
        </div>
      )}

      {/* 8 Required Dynamic Admin KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total DCMs"
          value={dcms.length}
          subtext={`${totalActiveDcms} active centres`}
          icon={Building2}
          tone="navy"
        />
        <KpiCard
          label="Total FEs"
          value={fes.length}
          subtext={`${fes.filter((f) => f.status === 'Active').length} active accounts`}
          icon={Users}
          tone="slate"
        />
        <KpiCard
          label="RM Inward (kg)"
          value={formatKg(dateSummary.rmInward)}
          subtext={`On ${formatDate(selectedDate)}`}
          icon={PackagePlus}
          tone="emerald"
        />
        <KpiCard
          label="Total Processing (kg)"
          value={formatKg(dateSummary.rmProcessing)}
          subtext={`RM processed`}
          icon={Cog}
          tone="blue"
        />
        <KpiCard
          label="Total Wastage (kg)"
          value={formatKg(dateSummary.rmWastage)}
          subtext={`Recorded wastage`}
          icon={Trash2}
          tone="rose"
        />
        <KpiCard
          label="Closing Stock (kg)"
          value={formatKg(dateSummary.rmClosing)}
          subtext={`RM ledger balance`}
          icon={Warehouse}
          tone="amber"
        />
        <KpiCard
          label="SFG Dispatch (kg)"
          value={formatKg(dateSummary.sfgDispatchKg)}
          subtext={`${formatBags(dateSummary.sfgDispatchBags)} bags dispatched`}
          icon={Truck}
          tone="violet"
        />
        <KpiCard
          label="Submitted Reports"
          value={totalSubmittedReportsAll}
          subtext={`${submittedOnDate} on ${formatDate(selectedDate).slice(0, 6)} · ${draftOnDate} draft`}
          icon={FileCheck2}
          tone="emerald"
        />
      </div>

      {/* Progress Strip */}
      <div className="erp-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Network Completion Status — {formatDate(selectedDate)}
            </h3>
            <p className="text-xs text-slate-500">
              {totalCompletedDcms} completed · {totalPendingDcms} pending · {submittedOnDate} submitted FEs · {draftOnDate} draft FEs
            </p>
          </div>
          <Link to="/admin/daily-reports" className="text-xs font-semibold text-emerald-700 hover:underline">
            Open Full Daily Reports →
          </Link>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
            style={{
              width: `${totalActiveDcms > 0 ? Math.round((totalCompletedDcms / totalActiveDcms) * 100) : 0}%`,
            }}
          />
        </div>
      </div>

      {/* FE Submission Monitoring Table */}
      <div className="erp-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">FE Submission Monitoring</h3>
            <p className="text-xs text-slate-500">
              Click any Field Executive row to inspect their complete daily report for {formatDate(selectedDate)}.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead className="glass-table-head text-[11px] font-bold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="border-b border-slate-200/80 px-5 py-3">FE Name</th>
                <th className="border-b border-slate-200/80 px-4 py-3 text-right">Assigned DCMs</th>
                <th className="border-b border-slate-200/80 px-4 py-3 text-right">Completed</th>
                <th className="border-b border-slate-200/80 px-4 py-3 text-right">Pending</th>
                <th className="border-b border-slate-200/80 px-4 py-3 w-[180px]">Progress</th>
                <th className="border-b border-slate-200/80 px-4 py-3 text-right">RM Inward</th>
                <th className="border-b border-slate-200/80 px-5 py-3">Submission Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/[0.06] bg-white/25">
              {feMonitoring.map((fe) => (
                <tr
                  key={fe.feId}
                  onClick={() => {
                    if (fe.submission) {
                      setInspectSub(fe.submission);
                    } else {
                      toast.info(`${fe.feName} has not submitted a final report for ${formatDate(selectedDate)} yet.`);
                    }
                  }}
                  className="cursor-pointer transition-colors hover:bg-slate-50"
                >
                  <td className="px-5 py-3">
                    <p className="font-semibold text-slate-900">{fe.feName}</p>
                    <p className="text-[11px] text-slate-400">@{fe.username}</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium">{fe.assignedCount}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-emerald-700">
                    {fe.completedCount}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-amber-700">{fe.pendingCount}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${fe.progressPct}%` }}
                        />
                      </div>
                      <span className="w-9 text-right text-[11px] font-semibold text-slate-600 tabular-nums">
                        {fe.progressPct}%
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                    {formatKg(fe.summary.rmInward)}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={fe.submissionStatus} size="xs" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Commodity Summary + Latest Activities */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="erp-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Commodity-Wise Summary ({formatDate(selectedDate)})
              </h3>
              <p className="text-xs text-slate-500">RM and SFG tracked independently</p>
            </div>
            <Link to="/admin/commodities" className="text-xs font-semibold text-emerald-700 hover:underline">
              Manage
            </Link>
          </div>
          {commoditySummary.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-slate-500">
              No commodity transactions recorded on {formatDate(selectedDate)}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Commodity</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5 text-right">Inward</th>
                    <th className="px-3 py-2.5 text-right">Processing</th>
                    <th className="px-3 py-2.5 text-right">Wastage</th>
                    <th className="px-4 py-2.5 text-right">Closing / Dispatch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {commoditySummary.map((c) => (
                    <tr key={c.key}>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{c.commodityName}</td>
                      <td className="px-3 py-2.5"><StatusBadge status={c.materialType} size="xs" /></td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatKg(c.inward)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatKg(c.processing)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatKg(c.wastage)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-bold">
                        {c.materialType === 'SFG'
                          ? `${formatKg(c.sfgDispatchKg)} (${formatBags(c.sfgDispatchBags)} bags)`
                          : formatKg(c.closingStock)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="erp-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Activity className="h-4 w-4 text-emerald-600" />
              Latest Audit Activities
            </h3>
            <Link to="/admin/settings" className="text-xs font-semibold text-emerald-700 hover:underline">
              Full Log
            </Link>
          </div>
          <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1 scrollbar-thin">
            {auditLogs.slice(0, 8).map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{log.targetLabel || log.action}</span>
                  <span className="text-[10px] text-slate-400">{formatDateTime(log.timestamp)}</span>
                </div>
                <p className="mt-0.5 text-slate-600">{log.details}</p>
                <p className="mt-1 text-[10px] font-semibold text-slate-400">
                  {log.action.replace(/_/g, ' ')} · by {log.actorName}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <SubmissionReviewModal
        open={Boolean(inspectSub)}
        onClose={() => setInspectSub(null)}
        submission={inspectSub}
        isAdmin
        onRequestUnlock={(sub) => setUnlockTarget(sub)}
      />

      <ConfirmDialog
        open={Boolean(unlockTarget)}
        onClose={() => setUnlockTarget(null)}
        onConfirm={handleConfirmUnlock}
        title="Unlock Submitted Daily Report"
        variant="warning"
        requireReason
        reasonLabel="Mandatory Unlock Reason"
        confirmLabel="Confirm & Unlock"
        description={
          unlockTarget
            ? `Unlocking ${unlockTarget.feName}'s report for ${formatDate(unlockTarget.date)} (v${unlockTarget.version}) will allow them to edit and resubmit. The original snapshot and this unlock event will be preserved in audit history.`
            : ''
        }
      />
    </div>
  );
}
