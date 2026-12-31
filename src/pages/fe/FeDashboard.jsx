import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cog,
  PackagePlus,
  Trash2,
} from 'lucide-react';
import {
  CHART_COLORS,
  ChartCard,
  ComparisonBarChart,
} from '../../components/charts/OpsCharts';
import { KpiCard } from '../../components/common/KpiCard';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { buildDayWiseSeries } from '../../services/reportService';
import { getFeDateStatus, getSubmissionForFeDate } from '../../services/submissionService';
import { summarizeEntries } from '../../utils/calculations';
import { formatDate, formatDateTime, formatKg, getTodayISO } from '../../utils/formatters';

export function FeDashboard() {
  const { currentUser, currentFe } = useAuth();
  const { dcms, enrichedLedgerRows, dailySubmissions, dailyDrafts } = useAppData();

  const feId = currentFe?.id || currentUser?.feId;
  const today = getTodayISO();

  const assignedDcms = useMemo(
    () => dcms.filter((d) => d.feId === feId && d.status === 'Active'),
    [dcms, feId]
  );

  const feAllRows = useMemo(
    () => enrichedLedgerRows.filter((r) => r.feId === feId),
    [enrichedLedgerRows, feId]
  );

  const todayRows = useMemo(
    () => feAllRows.filter((r) => r.date === today),
    [feAllRows, today]
  );

  const todaySummary = useMemo(() => summarizeEntries(todayRows), [todayRows]);
  const completedTodayCount = useMemo(() => {
    const activeIds = new Set(assignedDcms.map((d) => d.id));
    return new Set(todayRows.filter((r) => activeIds.has(r.dcmId)).map((r) => r.dcmId)).size;
  }, [assignedDcms, todayRows]);

  const pendingTodayCount = Math.max(0, assignedDcms.length - completedTodayCount);
  const progressPct =
    assignedDcms.length > 0 ? Math.round((completedTodayCount / assignedDcms.length) * 100) : 0;

  const todayStatus = getFeDateStatus(dailySubmissions, dailyDrafts, feId, today);
  const todaySub = getSubmissionForFeDate(dailySubmissions, feId, today);

  const latestSubmission = useMemo(() => {
    const mine = dailySubmissions
      .filter((s) => s.feId === feId)
      .sort((a, b) => b.date.localeCompare(a.date));
    return mine[0] || null;
  }, [dailySubmissions, feId]);

  const recentSeries = useMemo(() => {
    const all = buildDayWiseSeries(feAllRows, dailySubmissions.filter((s) => s.feId === feId));
    return all.slice(-10);
  }, [feAllRows, dailySubmissions, feId]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${currentUser?.fullName}`}
        subtitle={`Field Executive Operations Overview · ${formatDate(today)} · ${assignedDcms.length} active DCMs assigned`}
        badge={<StatusBadge status={todayStatus} label={todayStatus === 'Submitted' ? 'Today: Submitted & Locked' : `Today: ${todayStatus}`} />}
        actions={
          <Link to={`/fe/daily-entry?date=${today}`} className="erp-btn-primary">
            <ClipboardCheck className="h-4 w-4" />
            {todaySub?.locked ? 'View Today’s Locked Report' : 'Open Daily Entry'}
          </Link>
        }
      />

      {/* 6 Required FE KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label="Total Assigned DCMs"
          value={assignedDcms.length}
          subtext="Active centres"
          icon={Building2}
          tone="navy"
        />
        <KpiCard
          label="Today's Completed"
          value={completedTodayCount}
          subtext={`${progressPct}% of assigned`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <KpiCard
          label="Pending DCMs"
          value={pendingTodayCount}
          subtext={pendingTodayCount === 0 ? 'All done!' : 'Awaiting entry'}
          icon={Clock}
          tone={pendingTodayCount > 0 ? 'amber' : 'emerald'}
        />
        <KpiCard
          label="Today's RM Inward"
          value={formatKg(todaySummary.rmInward)}
          subtext="Raw material received"
          icon={PackagePlus}
          tone="blue"
        />
        <KpiCard
          label="Today's Processing"
          value={formatKg(todaySummary.rmProcessing)}
          subtext="Processed today"
          icon={Cog}
          tone="violet"
        />
        <KpiCard
          label="Today's Wastage"
          value={formatKg(todaySummary.rmWastage)}
          subtext="Recorded wastage"
          icon={Trash2}
          tone="rose"
        />
      </div>

      {/* Submission Progress + Latest Status */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="erp-card p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Today’s Submission Progress</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {formatDate(today)} · {completedTodayCount} of {assignedDcms.length} assigned DCMs have saved entries
              </p>
            </div>
            <StatusBadge status={todayStatus} />
          </div>

          <div className="mt-4">
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  todaySub?.locked ? 'bg-emerald-600' : 'bg-emerald-500'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{progressPct}% completed</span>
              <span>{pendingTodayCount} pending</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'RM Closing (Today)', value: formatKg(todaySummary.rmClosing) },
              { label: 'SFG Dispatch (kg)', value: formatKg(todaySummary.sfgDispatchKg) },
              { label: 'SFG Bags', value: todaySummary.sfgDispatchBags },
              { label: 'Entry Rows', value: todaySummary.entryCount },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  {item.label}
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="erp-card flex flex-col justify-between p-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Latest Daily Submission</h3>
            <p className="mt-0.5 text-xs text-slate-500">Most recent report on file</p>

            {latestSubmission ? (
              <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                    <CalendarDays className="h-3.5 w-3.5 text-emerald-600" />
                    {formatDate(latestSubmission.date)}
                  </span>
                  <StatusBadge status={latestSubmission.status} size="xs" />
                </div>
                <p className="text-slate-500">
                  Submitted: <strong className="text-slate-700">{formatDateTime(latestSubmission.submittedAt)}</strong>
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <p className="text-[10px] text-slate-400">RM Inward</p>
                    <p className="font-bold text-slate-800 tabular-nums">
                      {formatKg(latestSubmission.summary?.rmInward)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Processing</p>
                    <p className="font-bold text-slate-800 tabular-nums">
                      {formatKg(latestSubmission.summary?.rmProcessing)}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                No final submissions yet. Start your first daily report from Daily Entry.
              </p>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 pt-2">
            <Link
              to="/fe/submissions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              View all submissions <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/fe/reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              My Reports <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Activity Trend Chart */}
      <ChartCard
        title="Recent 10 Active Days — RM Inward, Processing & Wastage"
        subtitle="Dynamically aggregated from your recorded entries in MongoDB Atlas"
        hasData={recentSeries.length > 0}
        emptyText="Submit daily entries to visualize your operational trends."
      >
        <ComparisonBarChart
          data={recentSeries}
          xKey="date"
          bars={[
            { key: 'rmInward', name: 'RM Inward (kg)', color: CHART_COLORS.emerald },
            { key: 'rmProcessing', name: 'Processing (kg)', color: CHART_COLORS.blue },
            { key: 'rmWastage', name: 'Wastage (kg)', color: CHART_COLORS.rose },
          ]}
        />
      </ChartCard>
    </div>
  );
}
