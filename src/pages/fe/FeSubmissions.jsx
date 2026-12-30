import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, FileEdit, Lock, LockOpen } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SubmissionReviewModal } from '../../components/forms/SubmissionReviewModal';
import { DataTable } from '../../components/tables/DataTable';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import { summarizeEntries } from '../../utils/calculations';
import { formatDate, formatDateTime, formatKg } from '../../utils/formatters';

export function FeSubmissions() {
  const { currentUser, currentFe } = useAuth();
  const { dailySubmissions, dailyDrafts } = useAppData();
  const feId = currentFe?.id || currentUser?.feId;

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedSub, setSelectedSub] = useState(null);

  const combinedRows = useMemo(() => {
    const subs = dailySubmissions
      .filter((s) => s.feId === feId)
      .map((s) => ({
        id: s.id,
        kind: 'submission',
        date: s.date,
        status: s.status,
        locked: s.locked,
        version: s.version || 1,
        timestamp: s.submittedAt,
        summary: s.summary || summarizeEntries(s.entries || []),
        raw: s,
      }));

    const subKeys = new Set(subs.map((s) => s.date));
    const drafts = dailyDrafts
      .filter((d) => d.feId === feId && !subKeys.has(d.date) && (d.entries?.length || 0) > 0)
      .map((d) => ({
        id: d.id,
        kind: 'draft',
        date: d.date,
        status: 'Draft',
        locked: false,
        version: 0,
        timestamp: d.updatedAt,
        summary: summarizeEntries(d.entries || []),
        raw: d,
      }));

    return [...subs, ...drafts]
      .filter((r) => (statusFilter === 'ALL' ? true : r.status === statusFilter))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [dailySubmissions, dailyDrafts, feId, statusFilter]);

  const columns = [
    {
      key: 'date',
      label: 'Date',
      render: (r) => <span className="font-semibold text-slate-900">{formatDate(r.date)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <StatusBadge
          status={r.status}
          label={r.locked ? `${r.status} & Locked` : r.status}
          size="xs"
        />
      ),
    },
    {
      key: 'version',
      label: 'Rev',
      align: 'center',
      render: (r) => (r.version ? <span className="font-mono text-xs text-slate-600">v{r.version}</span> : '—'),
    },
    {
      key: 'dcms',
      label: 'DCMs',
      align: 'right',
      accessor: (r) => r.summary.dcmCount,
    },
    {
      key: 'rmInward',
      label: 'RM Inward',
      align: 'right',
      accessor: (r) => r.summary.rmInward,
      render: (r) => formatKg(r.summary.rmInward),
    },
    {
      key: 'rmProcessing',
      label: 'Processing',
      align: 'right',
      accessor: (r) => r.summary.rmProcessing,
      render: (r) => formatKg(r.summary.rmProcessing),
    },
    {
      key: 'rmWastage',
      label: 'Wastage',
      align: 'right',
      accessor: (r) => r.summary.rmWastage,
      render: (r) => formatKg(r.summary.rmWastage),
    },
    {
      key: 'sfgDispatchKg',
      label: 'SFG Dispatch',
      align: 'right',
      accessor: (r) => r.summary.sfgDispatchKg,
      render: (r) => formatKg(r.summary.sfgDispatchKg),
    },
    {
      key: 'timestamp',
      label: 'Last Updated / Submitted',
      render: (r) => <span className="text-xs text-slate-500">{formatDateTime(r.timestamp)}</span>,
    },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      searchable: false,
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          {r.kind === 'submission' && (
            <button
              type="button"
              onClick={() => setSelectedSub(r.raw)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Eye className="h-3.5 w-3.5" />
              View
            </button>
          )}
          {!r.locked && (
            <Link
              to={`/fe/daily-entry?date=${r.date}`}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {r.status === 'Unlocked' ? <LockOpen className="h-3.5 w-3.5" /> : <FileEdit className="h-3.5 w-3.5" />}
              {r.status === 'Unlocked' ? 'Correct' : 'Continue'}
            </Link>
          )}
          {r.locked && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-500">
              <Lock className="h-3 w-3" /> Locked
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Submissions"
        subtitle="Track all your daily drafts, locked final reports, and Admin-unlocked revisions."
        actions={
          <Link to="/fe/daily-entry" className="erp-btn-primary">
            New Daily Entry
          </Link>
        }
      />

      <DataTable
        data={combinedRows}
        columns={columns}
        defaultSortKey="date"
        defaultSortDir="desc"
        searchPlaceholder="Search by date or status..."
        toolbarLeft={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="erp-input w-auto py-1.5 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="Submitted">Submitted</option>
            <option value="Resubmitted">Resubmitted</option>
            <option value="Unlocked">Unlocked</option>
            <option value="Draft">Draft</option>
          </select>
        }
        emptyTitle="No submissions found"
        emptyDescription="Start entering daily operational records to see drafts and submitted reports here."
      />

      <SubmissionReviewModal
        open={Boolean(selectedSub)}
        onClose={() => setSelectedSub(null)}
        submission={selectedSub}
        isAdmin={false}
      />
    </div>
  );
}
