import React, { useMemo, useState } from 'react';
import {
  CHART_COLORS,
  ChartCard,
  ComparisonBarChart,
  RmVsSfgChart,
  SingleBarChart,
  SingleLineChart,
} from '../../../components/charts/OpsCharts';
import { ExportButtons } from '../../../components/common/ExportButtons';
import { PageHeader } from '../../../components/common/PageHeader';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { useAppData } from '../../../context/AppDataContext';
import {
  buildCommodityBreakdown,
  buildDayWiseSeries,
  exportRowsToCsv,
  exportSheetsToExcel,
  filterRows,
} from '../../../services/reportService';
import { summarizeEntries } from '../../../utils/calculations';
import { formatBags, formatDate, formatKg, formatNumber, formatPct } from '../../../utils/formatters';

export function DayWiseAnalysis() {
  const { enrichedLedgerRows, dailySubmissions, dateBounds } = useAppData();

  const [dateFrom, setDateFrom] = useState(dateBounds.minDate || '');
  const [dateTo, setDateTo] = useState(dateBounds.maxDate || '');
  const [commCategoryFilter, setCommCategoryFilter] = useState('ALL'); // 'ALL' | 'RM' | 'SFG'

  const filtered = useMemo(
    () => filterRows(enrichedLedgerRows, { dateFrom, dateTo }),
    [enrichedLedgerRows, dateFrom, dateTo]
  );

  const daySeries = useMemo(
    () => buildDayWiseSeries(filtered, dailySubmissions),
    [filtered, dailySubmissions]
  );

  const summary = useMemo(() => {
    const s = summarizeEntries(filtered);
    const firstDay = daySeries[0];
    const lastDay = daySeries[daySeries.length - 1];
    return {
      ...s,
      periodOpening: firstDay ? firstDay.rmOpening : 0,
      periodClosing: lastDay ? lastDay.rmClosing : 0,
      submittedFesTotal: daySeries.reduce((a, d) => a + d.submittedFes, 0),
    };
  }, [filtered, daySeries]);

  const commodityRows = useMemo(() => {
    const base =
      commCategoryFilter === 'ALL'
        ? filtered
        : filtered.filter((r) => r.materialType === commCategoryFilter);
    return buildCommodityBreakdown(base);
  }, [filtered, commCategoryFilter]);

  const exportCols = [
    { key: 'date', label: 'Date' },
    { key: 'rmOpening', label: 'RM Opening (kg)' },
    { key: 'rmInward', label: 'RM Inward (kg)' },
    { key: 'rmProcessing', label: 'RM Processing (kg)' },
    { key: 'rmWastage', label: 'RM Wastage (kg)' },
    { key: 'rmClosing', label: 'RM Closing (kg)' },
    { key: 'sfgDispatchKg', label: 'SFG Dispatch (kg)' },
    { key: 'sfgDispatchBags', label: 'SFG Dispatch (Bags)' },
    { key: 'activeDcmCount', label: 'Active DCMs' },
    { key: 'submittedFes', label: 'Submitted FEs' },
  ];

  const metaLines = [`Report: Day-Wise Analysis`, `Date Range: ${dateFrom || 'Start'} to ${dateTo || 'End'}`];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Day-Wise & Commodity Analysis"
        subtitle="Track daily inward, processing, wastage, closing balances, RM vs SFG output, and commodity-wise performance."
        actions={
          <ExportButtons
            onCsv={() =>
              exportRowsToCsv({
                rows: daySeries,
                columns: exportCols,
                filename: `day-wise-analysis-${dateFrom || 'all'}-${dateTo || 'all'}.csv`,
                metaLines,
              })
            }
            onExcel={() =>
              exportSheetsToExcel({
                filename: `day-wise-analysis.xlsx`,
                sheets: [
                  { name: 'Day-Wise Summary', columns: exportCols, rows: daySeries, metaLines },
                  {
                    name: 'Commodity Summary',
                    columns: [
                      { key: 'materialType', label: 'Category' },
                      { key: 'commodityName', label: 'Commodity' },
                      { key: 'inward', label: 'Inward (kg)' },
                      { key: 'processing', label: 'Processing (kg)' },
                      { key: 'wastage', label: 'Wastage (kg)' },
                      { key: 'closingStock', label: 'Closing Stock (kg)' },
                      { key: 'sfgDispatchKg', label: 'SFG Dispatch (kg)' },
                      { key: 'sfgDispatchBags', label: 'SFG Bags' },
                    ],
                    rows: commodityRows,
                  },
                ],
              })
            }
            onPrint={() => window.print()}
            disabled={!daySeries.length}
          />
        }
      />

      {/* Date Range Controls */}
      <div className="erp-card flex flex-wrap items-end justify-between gap-3 p-4 no-print">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">From Date</label>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="erp-input py-1.5 text-xs" />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-slate-500">To Date</label>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="erp-input py-1.5 text-xs" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dateBounds.minDate && (
            <button
              type="button"
              onClick={() => {
                setDateFrom(dateBounds.minDate);
                setDateTo(dateBounds.maxDate);
              }}
              className="erp-btn-secondary py-1.5 text-xs"
            >
              All Active Dates
            </button>
          )}
          {dateBounds.dates.length >= 7 && (
            <button
              type="button"
              onClick={() => {
                setDateFrom(dateBounds.dates[dateBounds.dates.length - 7]);
                setDateTo(dateBounds.maxDate);
              }}
              className="erp-btn-secondary py-1.5 text-xs"
            >
              Last 7 Active Days
            </button>
          )}
        </div>
      </div>

      {/* Period KPI Strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          { label: 'Total Opening (Period Start)', value: formatKg(summary.periodOpening) },
          { label: 'Total RM Inward', value: formatKg(summary.rmInward), accent: 'text-emerald-700' },
          { label: 'Total Processing', value: formatKg(summary.rmProcessing), accent: 'text-blue-700' },
          { label: 'Total Wastage', value: formatKg(summary.rmWastage), accent: 'text-rose-600' },
          { label: 'Closing Stock (Last Date)', value: formatKg(summary.periodClosing), hint: daySeries.length ? `On ${formatDate(daySeries[daySeries.length - 1].date)}` : '' },
          { label: 'Total SFG Dispatch (kg)', value: formatKg(summary.sfgDispatchKg), accent: 'text-violet-700' },
          { label: 'Total SFG Dispatch (Bags)', value: formatBags(summary.sfgDispatchBags) },
          { label: 'Completed DCMs (Unique)', value: summary.dcmCount },
          { label: 'Submitted FE Reports', value: summary.submittedFesTotal },
          { label: 'Active Dates Analyzed', value: daySeries.length },
        ].map((k) => (
          <div key={k.label} className="erp-card px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{k.label}</p>
            <p className={`mt-1 text-lg font-bold tabular-nums ${k.accent || 'text-slate-900'}`}>{k.value}</p>
            {k.hint && <p className="mt-0.5 text-[10px] text-slate-400">{k.hint}</p>}
          </div>
        ))}
      </div>

      {/* All 6 Required Dynamic Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartCard title="1. Daily RM Inward (Bar)" subtitle="Raw material received per day (kg)" hasData={daySeries.length > 0}>
          <SingleBarChart data={daySeries} yKey="rmInward" name="RM Inward" color={CHART_COLORS.emerald} />
        </ChartCard>
        <ChartCard title="2. Daily Processing (Line)" subtitle="Total raw material processed per day (kg)" hasData={daySeries.length > 0}>
          <SingleLineChart data={daySeries} yKey="rmProcessing" name="Processing" color={CHART_COLORS.blue} />
        </ChartCard>
        <ChartCard title="3. Daily Wastage (Bar)" subtitle="Daily recorded wastage (kg)" hasData={daySeries.length > 0}>
          <SingleBarChart data={daySeries} yKey="rmWastage" name="Wastage" color={CHART_COLORS.rose} />
        </ChartCard>
        <ChartCard title="4. Daily Closing Stock (Line)" subtitle="End-of-day RM closing stock balance (kg)" hasData={daySeries.length > 0}>
          <SingleLineChart data={daySeries} yKey="rmClosing" name="Closing Stock" color={CHART_COLORS.amber} />
        </ChartCard>
        <ChartCard title="5. RM vs SFG Comparison" subtitle="RM Inward & Processing compared to SFG Dispatch (kg)" hasData={daySeries.length > 0}>
          <RmVsSfgChart data={daySeries} />
        </ChartCard>
        <ChartCard title="6. Daily SFG Dispatch (Bar)" subtitle="Semi-finished goods dispatched per day (kg)" hasData={daySeries.length > 0}>
          <SingleBarChart data={daySeries} yKey="sfgDispatchKg" name="SFG Dispatch" color={CHART_COLORS.violet} />
        </ChartCard>
      </div>

      {/* Section D: Commodity-Wise Analysis */}
      <div className="erp-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Commodity-Wise Analysis (RM &amp; SFG)</h2>
            <p className="text-xs text-slate-500">
              Inward, processing, wastage, closing stock &amp; SFG dispatch separated strictly by commodity category.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-white/80 bg-slate-900/[0.06] p-1 backdrop-blur-md">
            {['ALL', 'RM', 'SFG'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCommCategoryFilter(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                  commCategoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'ALL' ? 'All' : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5">
          <div className="mb-5 h-[240px]">
            {commodityRows.length > 0 ? (
              <ComparisonBarChart
                data={commodityRows}
                xKey="commodityName"
                isDate={false}
                bars={[
                  { key: 'inward', name: 'Inward (kg)', color: CHART_COLORS.emerald },
                  { key: 'processing', name: 'Processing (kg)', color: CHART_COLORS.blue },
                  { key: 'wastage', name: 'Wastage (kg)', color: CHART_COLORS.rose },
                  { key: 'sfgDispatchKg', name: 'SFG Dispatch (kg)', color: CHART_COLORS.violet },
                ]}
              />
            ) : (
              <p className="py-12 text-center text-xs text-slate-400">No commodity data for selected filters.</p>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Commodity</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5 text-right">DCMs</th>
                  <th className="px-3 py-2.5 text-right">Inward (kg)</th>
                  <th className="px-3 py-2.5 text-right">Processing (kg)</th>
                  <th className="px-3 py-2.5 text-right">Wastage (kg)</th>
                  <th className="px-3 py-2.5 text-right">Wastage %</th>
                  <th className="px-3 py-2.5 text-right">Closing (kg)</th>
                  <th className="px-4 py-2.5 text-right">SFG Dispatch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {commodityRows.map((c) => (
                  <tr key={c.key} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-bold text-slate-900">{c.commodityName}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={c.materialType} size="xs" /></td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{c.dcmCount}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700 font-medium">{formatNumber(c.inward)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(c.processing)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-rose-600">{formatNumber(c.wastage)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatPct(c.wastagePct)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-bold">{formatNumber(c.closingStock)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-violet-700 font-semibold">
                      {c.materialType === 'SFG'
                        ? `${formatNumber(c.sfgDispatchKg)} kg (${formatBags(c.sfgDispatchBags)} bags)`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Date-Wise Summary Table */}
      <div className="erp-card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-bold text-slate-900">Daily Breakdown Table</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-3 py-2.5 text-right">Opening</th>
                <th className="px-3 py-2.5 text-right">Inward</th>
                <th className="px-3 py-2.5 text-right">Processing</th>
                <th className="px-3 py-2.5 text-right">Wastage</th>
                <th className="px-3 py-2.5 text-right">Closing</th>
                <th className="px-3 py-2.5 text-right">SFG (kg)</th>
                <th className="px-3 py-2.5 text-right">Bags</th>
                <th className="px-4 py-2.5 text-right">Submitted FEs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {daySeries.map((d) => (
                <tr key={d.date} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-semibold text-slate-900">{formatDate(d.date)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(d.rmOpening)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700 font-medium">{formatNumber(d.rmInward)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-blue-700">{formatNumber(d.rmProcessing)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-rose-600">{formatNumber(d.rmWastage)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums font-bold">{formatNumber(d.rmClosing)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-violet-700 font-medium">{formatNumber(d.sfgDispatchKg)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatBags(d.sfgDispatchBags)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{d.submittedFes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
