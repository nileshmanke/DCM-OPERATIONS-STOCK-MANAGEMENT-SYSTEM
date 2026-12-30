import React, { useMemo, useState } from 'react';
import { Cog, PackagePlus, Trash2, Truck } from 'lucide-react';
import {
  CHART_COLORS,
  ChartCard,
  SingleBarChart,
  SingleLineChart,
} from '../../components/charts/OpsCharts';
import { ExportButtons } from '../../components/common/ExportButtons';
import { KpiCard } from '../../components/common/KpiCard';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable } from '../../components/tables/DataTable';
import { useAppData } from '../../context/AppDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  buildDayWiseSeries,
  exportRowsToCsv,
  exportSheetsToExcel,
  filterRows,
} from '../../services/reportService';
import { summarizeEntries } from '../../utils/calculations';
import { formatBags, formatDate, formatKg, formatNumber } from '../../utils/formatters';

export function FeReports() {
  const { currentUser, currentFe } = useAuth();
  const { enrichedLedgerRows, dailySubmissions, dateBounds } = useAppData();
  const feId = currentFe?.id || currentUser?.feId;

  const [dateFrom, setDateFrom] = useState(dateBounds.minDate || '');
  const [dateTo, setDateTo] = useState(dateBounds.maxDate || '');
  const [materialType, setMaterialType] = useState('ALL');

  const rows = useMemo(
    () =>
      filterRows(enrichedLedgerRows, {
        feId,
        dateFrom,
        dateTo,
        materialType,
      }),
    [enrichedLedgerRows, feId, dateFrom, dateTo, materialType]
  );

  const summary = useMemo(() => summarizeEntries(rows), [rows]);
  const daySeries = useMemo(
    () => buildDayWiseSeries(rows, dailySubmissions.filter((s) => s.feId === feId)),
    [rows, dailySubmissions, feId]
  );

  const exportCols = [
    { key: 'date', label: 'Date' },
    { key: 'dcmName', label: 'DCM Name' },
    { key: 'fcName', label: 'FC Name' },
    { key: 'materialType', label: 'Type' },
    { key: 'commodityName', label: 'Commodity' },
    { key: 'openingStock', label: 'Opening (kg)' },
    { key: 'inward', label: 'Inward (kg)' },
    { key: 'processing', label: 'Processing (kg)' },
    { key: 'wastage', label: 'Wastage (kg)' },
    { key: 'closingStock', label: 'Closing (kg)' },
    { key: 'sfgDispatchKg', label: 'SFG Dispatch (kg)' },
    { key: 'sfgDispatchBags', label: 'SFG Dispatch (Bags)' },
    { key: 'sourceStatus', label: 'Status' },
  ];

  const handleCsv = () => {
    exportRowsToCsv({
      rows,
      columns: exportCols,
      filename: `fe-report-${currentUser?.username}-${dateFrom || 'all'}-to-${dateTo || 'all'}.csv`,
      metaLines: [`FE: ${currentUser?.fullName}`, `Range: ${dateFrom || 'Start'} to ${dateTo || 'End'}`, `Type: ${materialType}`],
    });
  };

  const handleExcel = () => {
    exportSheetsToExcel({
      filename: `fe-report-${currentUser?.username}.xlsx`,
      sheets: [
        {
          name: 'My Report',
          columns: exportCols,
          rows,
          metaLines: [`FE: ${currentUser?.fullName}`, `Range: ${dateFrom || 'Start'} to ${dateTo || 'End'}`],
        },
      ],
    });
  };

  const columns = [
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'dcmName', label: 'DCM Name', render: (r) => <span className="font-medium text-slate-900">{r.dcmName}</span> },
    { key: 'materialType', label: 'Type', render: (r) => <StatusBadge status={r.materialType} size="xs" /> },
    { key: 'commodityName', label: 'Commodity' },
    { key: 'openingStock', label: 'Opening', align: 'right', render: (r) => formatNumber(r.openingStock) },
    { key: 'inward', label: 'Inward', align: 'right', render: (r) => formatNumber(r.inward) },
    { key: 'processing', label: 'Processing', align: 'right', render: (r) => formatNumber(r.processing) },
    { key: 'wastage', label: 'Wastage', align: 'right', render: (r) => formatNumber(r.wastage) },
    { key: 'closingStock', label: 'Closing', align: 'right', render: (r) => <strong>{formatNumber(r.closingStock)}</strong> },
    { key: 'sfgDispatchKg', label: 'SFG (kg)', align: 'right', render: (r) => (r.materialType === 'SFG' ? formatNumber(r.sfgDispatchKg) : '—') },
    { key: 'sfgDispatchBags', label: 'Bags', align: 'right', render: (r) => (r.materialType === 'SFG' ? formatBags(r.sfgDispatchBags) : '—') },
    { key: 'sourceStatus', label: 'Status', render: (r) => <StatusBadge status={r.sourceStatus} size="xs" /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Reports"
        subtitle="Personal operational summary, trends, and downloadable ledger for your assigned DCMs."
        actions={
          <ExportButtons
            onCsv={handleCsv}
            onExcel={handleExcel}
            onPrint={() => window.print()}
            disabled={!rows.length}
          />
        }
      />

      <div className="erp-card flex flex-wrap items-end gap-3 p-4 no-print">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">From Date</label>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="erp-input py-1.5 text-xs" />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">To Date</label>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="erp-input py-1.5 text-xs" />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">Category</label>
          <select value={materialType} onChange={(e) => setMaterialType(e.target.value)} className="erp-input py-1.5 text-xs">
            <option value="ALL">All (RM & SFG)</option>
            <option value="RM">RM Only</option>
            <option value="SFG">SFG Only</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            setDateFrom('');
            setDateTo('');
            setMaterialType('ALL');
          }}
          className="erp-btn-secondary py-1.5 text-xs"
        >
          Clear Filters
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total RM Inward" value={formatKg(summary.rmInward)} icon={PackagePlus} tone="emerald" />
        <KpiCard label="Total Processing" value={formatKg(summary.rmProcessing)} icon={Cog} tone="blue" />
        <KpiCard label="Total Wastage" value={formatKg(summary.rmWastage)} icon={Trash2} tone="rose" />
        <KpiCard
          label="Total SFG Dispatch"
          value={formatKg(summary.sfgDispatchKg)}
          subtext={`${formatBags(summary.sfgDispatchBags)} bags`}
          icon={Truck}
          tone="violet"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartCard title="Daily RM Inward Trend" hasData={daySeries.length > 0}>
          <SingleBarChart data={daySeries} yKey="rmInward" name="RM Inward" color={CHART_COLORS.emerald} />
        </ChartCard>
        <ChartCard title="Daily Processing Trend" hasData={daySeries.length > 0}>
          <SingleLineChart data={daySeries} yKey="rmProcessing" name="Processing" color={CHART_COLORS.blue} />
        </ChartCard>
      </div>

      <DataTable
        data={rows}
        columns={columns}
        defaultSortKey="date"
        defaultSortDir="desc"
        searchPlaceholder="Search DCM or commodity..."
      />
    </div>
  );
}
