import React, { useMemo, useState } from 'react';
import {
  CHART_COLORS,
  ChartCard,
  SingleBarChart,
  SingleLineChart,
} from '../../../components/charts/OpsCharts';
import { ExportButtons } from '../../../components/common/ExportButtons';
import { PageHeader } from '../../../components/common/PageHeader';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { DataTable } from '../../../components/tables/DataTable';
import { useAppData } from '../../../context/AppDataContext';
import {
  buildCommodityBreakdown,
  buildDayWiseSeries,
  exportRowsToCsv,
  exportSheetsToExcel,
  filterRows,
} from '../../../services/reportService';
import { summarizeEntries } from '../../../utils/calculations';
import { formatBags, formatDate, formatKg, formatNumber } from '../../../utils/formatters';

export function DcmWiseAnalysis() {
  const { dcms, fcMap, feMap, enrichedLedgerRows, dateBounds } = useAppData();

  // Default to the highest-activity DCM so charts look rich immediately
  const defaultDcmId = useMemo(() => {
    const counts = new Map();
    for (const r of enrichedLedgerRows) {
      counts.set(r.dcmId, (counts.get(r.dcmId) || 0) + (r.inward || 0) + (r.processing || 0));
    }
    let best = dcms[0]?.id || '';
    let bestVal = -1;
    for (const [id, val] of counts.entries()) {
      if (val > bestVal) {
        bestVal = val;
        best = id;
      }
    }
    return best;
  }, [enrichedLedgerRows, dcms]);

  const [selectedDcmId, setSelectedDcmId] = useState(defaultDcmId);
  const [dateFrom, setDateFrom] = useState(dateBounds.minDate || '');
  const [dateTo, setDateTo] = useState(dateBounds.maxDate || '');

  const dcm = dcms.find((d) => d.id === selectedDcmId);

  const dcmRows = useMemo(
    () =>
      filterRows(enrichedLedgerRows, {
        dcmId: selectedDcmId,
        dateFrom,
        dateTo,
      }),
    [enrichedLedgerRows, selectedDcmId, dateFrom, dateTo]
  );

  const daySeries = useMemo(() => buildDayWiseSeries(dcmRows), [dcmRows]);
  const summary = useMemo(() => {
    const s = summarizeEntries(dcmRows);
    const latest = daySeries[daySeries.length - 1];
    return { ...s, currentClosing: latest ? latest.rmClosing : 0 };
  }, [dcmRows, daySeries]);

  const commodityPerf = useMemo(() => buildCommodityBreakdown(dcmRows), [dcmRows]);

  const exportCols = [
    { key: 'date', label: 'Date' },
    { key: 'materialType', label: 'Type' },
    { key: 'commodityName', label: 'Commodity' },
    { key: 'openingStock', label: 'Opening (kg)' },
    { key: 'inward', label: 'Inward (kg)' },
    { key: 'processing', label: 'Processing (kg)' },
    { key: 'wastage', label: 'Wastage (kg)' },
    { key: 'closingStock', label: 'Closing (kg)' },
    { key: 'sfgDispatchKg', label: 'SFG Dispatch (kg)' },
    { key: 'sfgDispatchBags', label: 'SFG Bags' },
  ];

  const columns = [
    { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
    { key: 'materialType', label: 'Type', render: (r) => <StatusBadge status={r.materialType} size="xs" /> },
    { key: 'commodityName', label: 'Commodity' },
    { key: 'openingStock', label: 'Opening', align: 'right', render: (r) => formatNumber(r.openingStock) },
    { key: 'inward', label: 'Inward', align: 'right', render: (r) => <span className="text-emerald-700 font-medium">{formatNumber(r.inward)}</span> },
    { key: 'processing', label: 'Processing', align: 'right', render: (r) => formatNumber(r.processing) },
    { key: 'wastage', label: 'Wastage', align: 'right', render: (r) => <span className="text-rose-600">{formatNumber(r.wastage)}</span> },
    { key: 'closingStock', label: 'Closing', align: 'right', render: (r) => <strong>{formatNumber(r.closingStock)}</strong> },
    { key: 'sfgDispatchKg', label: 'SFG (kg)', align: 'right', render: (r) => (r.materialType === 'SFG' ? formatNumber(r.sfgDispatchKg) : '—') },
    { key: 'sfgDispatchBags', label: 'Bags', align: 'right', render: (r) => (r.materialType === 'SFG' ? formatBags(r.sfgDispatchBags) : '—') },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="DCM-Wise Analysis"
        subtitle="Deep-dive operational trends and commodity-wise performance for any individual collection centre."
        actions={
          <ExportButtons
            onCsv={() =>
              exportRowsToCsv({
                rows: dcmRows,
                columns: exportCols,
                filename: `dcm-analysis-${selectedDcmId}.csv`,
                metaLines: [`DCM: ${dcm?.name}`, `Range: ${dateFrom} to ${dateTo}`],
              })
            }
            onExcel={() =>
              exportSheetsToExcel({
                filename: `dcm-analysis-${selectedDcmId}.xlsx`,
                sheets: [{ name: dcm?.name?.slice(0, 25) || 'DCM', columns: exportCols, rows: dcmRows }],
              })
            }
            onPrint={() => window.print()}
            disabled={!dcmRows.length}
          />
        }
      />

      {/* Selector Bar */}
      <div className="erp-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-4 no-print">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">Select DCM</label>
          <select
            value={selectedDcmId}
            onChange={(e) => setSelectedDcmId(e.target.value)}
            className="erp-input py-1.5 text-xs font-semibold"
          >
            {dcms.map((d) => (
              <option key={d.id} value={d.id}>
                {d.id} — {d.name}
              </option>
            ))}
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

      {/* DCM Profile Banner */}
      {dcm && (
        <div className="erp-card flex flex-col gap-4 bg-gradient-to-r from-navy-900 to-navy-800 p-5 text-white lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                {dcm.id}
              </span>
              <StatusBadge status={dcm.status} size="xs" />
            </div>
            <h2 className="mt-1.5 text-xl font-bold">{dcm.name}</h2>
            <p className="mt-1 text-xs text-slate-300">
              FC: <strong className="text-white">{fcMap.get(dcm.fcId)?.name || '—'}</strong> · FE:{' '}
              <strong className="text-white">{feMap.get(dcm.feId)?.name || '—'}</strong> ·{' '}
              {[dcm.cluster, dcm.village].filter(Boolean).join(', ')}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: 'Total Inward', value: formatKg(summary.rmInward) },
              { label: 'Total Processing', value: formatKg(summary.rmProcessing) },
              { label: 'Total Wastage', value: formatKg(summary.rmWastage) },
              { label: 'Closing Stock', value: formatKg(summary.currentClosing) },
              { label: 'SFG Dispatch', value: `${formatKg(summary.sfgDispatchKg)}` },
            ].map((k) => (
              <div key={k.label} className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-sm">
                <p className="text-[10px] uppercase text-slate-300">{k.label}</p>
                <p className="mt-0.5 text-sm font-bold text-white tabular-nums">{k.value}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4 Required DCM Trend Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartCard title="DCM Daily Inward Trend" hasData={daySeries.length > 0}>
          <SingleBarChart data={daySeries} yKey="rmInward" name="Inward" color={CHART_COLORS.emerald} />
        </ChartCard>
        <ChartCard title="DCM Daily Processing Trend" hasData={daySeries.length > 0}>
          <SingleLineChart data={daySeries} yKey="rmProcessing" name="Processing" color={CHART_COLORS.blue} />
        </ChartCard>
        <ChartCard title="DCM Wastage Trend" hasData={daySeries.length > 0}>
          <SingleBarChart data={daySeries} yKey="rmWastage" name="Wastage" color={CHART_COLORS.rose} />
        </ChartCard>
        <ChartCard title="DCM Closing Stock Trend" hasData={daySeries.length > 0}>
          <SingleLineChart data={daySeries} yKey="rmClosing" name="Closing Stock" color={CHART_COLORS.amber} />
        </ChartCard>
      </div>

      {/* Commodity Breakdown for Selected DCM */}
      <div className="erp-card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-bold text-slate-900">Commodity-Wise Performance</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Commodity</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5 text-right">Inward</th>
                <th className="px-3 py-2.5 text-right">Processing</th>
                <th className="px-3 py-2.5 text-right">Wastage</th>
                <th className="px-3 py-2.5 text-right">Closing</th>
                <th className="px-4 py-2.5 text-right">SFG Dispatch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {commodityPerf.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-6 text-center text-slate-400">No entries in selected range.</td></tr>
              ) : (
                commodityPerf.map((c) => (
                  <tr key={c.key}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{c.commodityName}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={c.materialType} size="xs" /></td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatKg(c.inward)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatKg(c.processing)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatKg(c.wastage)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-bold">{formatKg(c.closingStock)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-violet-700">
                      {c.materialType === 'SFG' ? `${formatKg(c.sfgDispatchKg)} (${formatBags(c.sfgDispatchBags)} bags)` : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Date-Wise Detailed Table */}
      <DataTable
        data={dcmRows}
        columns={columns}
        defaultSortKey="date"
        defaultSortDir="desc"
        searchPlaceholder="Search date or commodity..."
      />
    </div>
  );
}
