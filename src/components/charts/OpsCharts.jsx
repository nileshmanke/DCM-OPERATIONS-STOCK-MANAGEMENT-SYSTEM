import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ComposedChart,
} from 'recharts';
import { formatDateShort, formatNumber } from '../../utils/formatters';
import { EmptyState } from '../common/EmptyState';

export const CHART_COLORS = {
  emerald: '#059669',
  emeraldLight: '#10b981',
  navy: '#0b182b',
  blue: '#2563eb',
  amber: '#d97706',
  rose: '#e11d48',
  violet: '#7c3aed',
  slate: '#64748b',
  teal: '#0d9488',
};

function CustomTooltip({ active, payload, label, unit = 'kg', isDateLabel = true }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 text-xs shadow-elevated backdrop-blur">
      <p className="mb-1.5 font-bold text-slate-900">
        {isDateLabel && /^\d{4}-\d{2}-\d{2}$/.test(label) ? formatDateShort(label) + ' (' + label + ')' : label}
      </p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey || entry.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {formatNumber(entry.value, 0)} {entry.unit || unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChartCard({ title, subtitle, children, right, hasData = true, emptyText = 'No operational records in selected range.' }) {
  return (
    <div className="erp-card flex flex-col p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {right}
      </div>
      <div className="h-[260px] w-full">
        {hasData ? (
          children
        ) : (
          <EmptyState title="No chart data" description={emptyText} compact />
        )}
      </div>
    </div>
  );
}

export function SingleBarChart({ data, xKey = 'date', yKey, name, color = CHART_COLORS.emerald, unit = 'kg', isDate = true }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickFormatter={isDate ? formatDateShort : undefined}
          axisLine={{ stroke: '#cbd5e1' }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : v)}
          axisLine={false}
          tickLine={false}
          width={48}
        />
        <Tooltip content={<CustomTooltip unit={unit} isDateLabel={isDate} />} />
        <Bar dataKey={yKey} name={name} fill={color} radius={[6, 6, 0, 0]} maxBarSize={38} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SingleLineChart({ data, xKey = 'date', yKey, name, color = CHART_COLORS.blue, unit = 'kg', isDate = true }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickFormatter={isDate ? formatDateShort : undefined}
          axisLine={{ stroke: '#cbd5e1' }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : v)}
          axisLine={false}
          tickLine={false}
          width={48}
        />
        <Tooltip content={<CustomTooltip unit={unit} isDateLabel={isDate} />} />
        <Line
          type="monotone"
          dataKey={yKey}
          name={name}
          stroke={color}
          strokeWidth={2.5}
          dot={{ r: 3, fill: color, strokeWidth: 0 }}
          activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ComparisonBarChart({ data, xKey = 'date', bars = [], isDate = true, unit = 'kg' }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickFormatter={isDate ? formatDateShort : undefined}
          axisLine={{ stroke: '#cbd5e1' }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : v)}
          axisLine={false}
          tickLine={false}
          width={48}
        />
        <Tooltip content={<CustomTooltip unit={unit} isDateLabel={isDate} />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {bars.map((b) => (
          <Bar
            key={b.key}
            dataKey={b.key}
            name={b.name}
            fill={b.color}
            radius={[5, 5, 0, 0]}
            maxBarSize={28}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function RmVsSfgChart({ data, xKey = 'date', isDate = true }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickFormatter={isDate ? formatDateShort : undefined}
          axisLine={{ stroke: '#cbd5e1' }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#64748b' }}
          tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : v)}
          axisLine={false}
          tickLine={false}
          width={48}
        />
        <Tooltip content={<CustomTooltip unit="kg" isDateLabel={isDate} />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar
          dataKey="rmProcessing"
          name="RM Processed (kg)"
          fill={CHART_COLORS.blue}
          radius={[5, 5, 0, 0]}
          maxBarSize={26}
        />
        <Bar
          dataKey="sfgDispatchKg"
          name="SFG Dispatched (kg)"
          fill={CHART_COLORS.violet}
          radius={[5, 5, 0, 0]}
          maxBarSize={26}
        />
        <Line
          type="monotone"
          dataKey="rmInward"
          name="RM Inward (kg)"
          stroke={CHART_COLORS.emerald}
          strokeWidth={2}
          dot={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
