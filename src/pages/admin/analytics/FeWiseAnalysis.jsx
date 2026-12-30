import React, { useMemo, useState } from 'react';
import {
  CHART_COLORS,
  ChartCard,
  ComparisonBarChart,
  SingleBarChart,
  SingleLineChart,
} from '../../../components/charts/OpsCharts';
import { ExportButtons } from '../../../components/common/ExportButtons';
import { PageHeader } from '../../../components/common/PageHeader';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { DataTable } from '../../../components/tables/DataTable';
import { useAppData } from '../../../context/AppDataContext';
import {
  buildDayWiseSeries,
  buildFePerformanceList,
  exportRowsToCsv,
  exportSheetsToExcel,
  filterRows,
} from '../../../services/reportService';
import { summarizeEntries } from '../../../utils/calculations';
import { formatBags, formatKg, formatNumber, formatPct } from '../../../utils/formatters';

export function FeWiseAnalysis() {
  const { fes, dcms, enrichedLedgerRows, dailySubmissions, dateBounds } = useAppData();

  const [selectedFeId, setSelectedFeId] = useState(fes[0]?.id || 'ALL');
  const [dateFrom, setDateFrom] = useState(dateBounds.minDate || '');
  const [dateTo, setDateTo] = useState(dateBounds.maxDate || '');

  const rangeRows = useMemo(
    () => filterRows(enrichedLedgerRows, { dateFrom, dateTo }),
    [enrichedLedgerRows, dateFrom, dateTo]
  );

  const selectedFeRows = useMemo(
    () => (selectedFeId === 'ALL' ? rangeRows : rangeRows.filter((r) => r.feId === selectedFeId)),
    [rangeRows, selectedFeId]
  );

  const daySeries = useMemo(
    () =>
      buildDayWiseSeries(
        selectedFeRows,
        selectedFeId === 'ALL'
          ? dailySubmissions
          : dailySubmissions.filter((s) => s.feId === selectedFeId)
      ),
    [selectedFeRows, dailySubmissions, selectedFeId]
  );

  const feComparison = useMemo(
    () => buildFePerformanceList({ fes, dcms, rows: rangeRows, submissions: dailySubmissions }),
    [fes, dcms, rangeRows, dailySubmissions]
  );

  const selectedFe = fes.find((f) => f.id === selectedFeId);
  const selectedSummary = useMemo(() => summarizeEntries(selectedFeRows), [selectedFeRows]);
  const assignedCount =
    selectedFeId === 'ALL'
      ? dcms.length
      : dcms.filter((d) => d.feId === selectedFeId).length;
  const submittedReportsCount =
    selectedFeId === 'ALL'
      ? dailySubmissions.filter((s) => s.status === 'Submitted' || s.status === 'Resubmitted').length
      : dailySubmissions.filter(
          (s) => s.feId === selectedFeId && (s.status === 'Submitted' || s.status === 'Resubmitted')
        ).length;

  const exportCols = [
    { key: 'feName', label: 'FE Name' },
    { key: 'username', label: 'Username' },
    { key: 'assignedDcms', label: 'Assigned DCMs' },
    { key: 'activeDcmEntries', label: 'Active DCMs' },
    { key: 'submittedReports', label: 'Submitted Reports' },
    { key: 'rmInward', label: 'RM Inward (kg)' },
    { key: 'rmProcessing', label: 'Processing (kg)' },
    { key: 'rmWastage', label: 'Wastage (kg)' },
    { key: 'sfgDispatchKg', label: 'SFG Dispatch (kg)' },
    { key: 'sfgDispatchBags', label: 'SFG Bags' },
    { key: 'wastagePct', label: 'Wastage %' },
  ];

  const columns = [
    { key: 'feName', label: 'FE Name', render: (r) => <span className="font-semibold text-slate-900">{r.feName}</span> },
    { key: 'assignedDcms', label: 'Assigned DCMs', align: 'right' },
    { key: 'activeDcmEntries', label: 'Active DCMs', align: 'right' },
    { key: 'submittedReports', label: 'Submitted Reports', align: 'right' },
    { key: 'rmInward', label: 'RM Inward', align: 'right', render: (r) => formatKg(r.rmInward) },
    { key: 'rmProcessing', label: 'Processing', align: 'right', render: (r) => formatKg(r.rmProcessing) },
    { key: 'rmWastage', label: 'Wastage', align: 'right', render: (r) => formatKg(r.rmWastage) },
    { key: 'wastagePct', label: 'Wastage %', align: 'right', render: (r) => formatPct(r.wastagePct) },
    { key: 'sfgDispatchKg', label: 'SFG Dispatch', align: 'right', render: (r) => `${formatNumber(r.sfgDispatchKg)} kg` },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} size="xs" /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="FE-Wise Analysis"
        subtitle="Compare Field Executive productivity, submission consistency, inward, processing, wastage, and SFG dispatch."
        actions={
          <ExportButtons
            onCsv={() =>
              exportRowsToCsv({
                rows: feComparison,
                columns: exportCols,
                filename: `fe-wise-analysis-${dateFrom || 'all'}-${dateTo || 'all'}.csv`,
              })
            }
            onExcel={() =>
              exportSheetsToExcel({
                filename: 'fe-wise-analysis.xlsx',
                sheets: [{ name: 'FE Performance', columns: exportCols, rows: feComparison }],
              })
            }
            onPrint={() => window.print()}
          />
        }
      />

      <div className="erp-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-3 no-print">
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">Field Executive</label>
          <select value={selectedFeId} onChange={(e) => setSelectedFeId(e.target.value)} className="erp-input py-1.5 text-xs font-semibold">
            <option value="ALL">All FEs (Combined)</option>
            {fes.map((f) => <option key={f.id} value={f.id}>{f.name} (@{f.username})</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">From Date</label>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="erp-input py-1.5 text-xs" />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">To Date</label>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="erp-input py-1.5 text-xs" />
        </div>
      </div>

      {/* Selected FE KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {[
          { label: 'Focus', value: selectedFe ? selectedFe.name.split(' ')[0] : 'All FEs' },
          { label: 'Assigned DCMs', value: assignedCount },
          { label: 'Active DCMs', value: selectedSummary.activeDcmCount },
          { label: 'RM Inward', value: formatKg(selectedSummary.rmInward) },
          { label: 'Processing', value: formatKg(selectedSummary.rmProcessing) },
          { label: 'Wastage', value: formatKg(selectedSummary.rmWastage) },
          { label: 'SFG Dispatch', value: `${formatKg(selectedSummary.sfgDispatchKg)}` },
          { label: 'Submitted Reports', value: submittedReportsCount },
        ].map((k) => (
          <div key={k.label} className="erp-card px-3.5 py-3">
            <p className="text-[10px] font-semibold uppercase text-slate-500">{k.label}</p>
            <p className="mt-1 truncate text-sm font-bold text-slate-900 tabular-nums">{k.value}</p>
          </div>
        ))}
      </div>

      {/* 4 Required FE Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartCard
          title="FE-Wise Daily Processing"
          subtitle={selectedFe ? `${selectedFe.name} daily trend` : 'All FEs combined'}
          hasData={daySeries.length > 0}
        >
          <SingleLineChart data={daySeries} yKey="rmProcessing" name="Processing" color={CHART_COLORS.blue} />
        </ChartCard>
        <ChartCard
          title="FE-Wise Daily Inward"
          subtitle={selectedFe ? `${selectedFe.name} daily trend` : 'All FEs combined'}
          hasData={daySeries.length > 0}
        >
          <SingleBarChart data={daySeries} yKey="rmInward" name="RM Inward" color={CHART_COLORS.emerald} />
        </ChartCard>
        <ChartCard
          title="FE-Wise Wastage"
          subtitle={selectedFe ? `${selectedFe.name} daily trend` : 'All FEs combined'}
          hasData={daySeries.length > 0}
        >
          <SingleBarChart data={daySeries} yKey="rmWastage" name="Wastage" color={CHART_COLORS.rose} />
        </ChartCard>
        <ChartCard
          title="FE-Wise DCM Performance Comparison"
          subtitle="Inward, Processing & SFG Dispatch across all FEs in date range"
          hasData={feComparison.length > 0}
        >
          <ComparisonBarChart
            data={feComparison}
            xKey="feName"
            isDate={false}
            bars={[
              { key: 'rmInward', name: 'RM Inward (kg)', color: CHART_COLORS.emerald },
              { key: 'rmProcessing', name: 'Processing (kg)', color: CHART_COLORS.blue },
              { key: 'sfgDispatchKg', name: 'SFG Dispatch (kg)', color: CHART_COLORS.violet },
            ]}
          />
        </ChartCard>
      </div>

      <DataTable
        data={feComparison}
        columns={columns}
        searchPlaceholder="Search FE name..."
        onRowClick={(r) => setSelectedFeId(r.feId)}
      />
    </div>
  );
}
