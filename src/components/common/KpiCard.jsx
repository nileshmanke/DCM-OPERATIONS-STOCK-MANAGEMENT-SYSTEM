import React from 'react';

const TONES = {
  emerald: {
    card: 'bg-gradient-to-br from-emerald-50/90 via-white to-white border-emerald-200/70',
    icon: 'bg-emerald-100 text-emerald-700',
    value: 'text-slate-900',
    accent: 'text-emerald-700',
  },
  navy: {
    card: 'bg-gradient-to-br from-navy-900 via-navy-800 to-navy-900 border-navy-700 text-white',
    icon: 'bg-white/10 text-emerald-300',
    value: 'text-white',
    accent: 'text-emerald-300',
    sub: 'text-slate-300',
    label: 'text-slate-300',
  },
  blue: {
    card: 'bg-gradient-to-br from-blue-50/80 via-white to-white border-blue-200/70',
    icon: 'bg-blue-100 text-blue-700',
    value: 'text-slate-900',
    accent: 'text-blue-700',
  },
  amber: {
    card: 'bg-gradient-to-br from-amber-50/80 via-white to-white border-amber-200/70',
    icon: 'bg-amber-100 text-amber-700',
    value: 'text-slate-900',
    accent: 'text-amber-700',
  },
  rose: {
    card: 'bg-gradient-to-br from-rose-50/80 via-white to-white border-rose-200/70',
    icon: 'bg-rose-100 text-rose-700',
    value: 'text-slate-900',
    accent: 'text-rose-700',
  },
  violet: {
    card: 'bg-gradient-to-br from-violet-50/80 via-white to-white border-violet-200/70',
    icon: 'bg-violet-100 text-violet-700',
    value: 'text-slate-900',
    accent: 'text-violet-700',
  },
  slate: {
    card: 'bg-white border-slate-200/80',
    icon: 'bg-slate-100 text-slate-700',
    value: 'text-slate-900',
    accent: 'text-slate-600',
  },
};

export function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'slate',
  badge,
  onClick,
}) {
  const t = TONES[tone] || TONES.slate;
  const clickable = typeof onClick === 'function';

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border p-4 shadow-card transition-all duration-200 ${t.card} ${
        clickable ? 'cursor-pointer hover:shadow-card-hover hover:-translate-y-0.5' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-xs font-semibold uppercase tracking-wide ${t.label || 'text-slate-500'}`}>
            {label}
          </p>
          <p className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${t.value}`}>
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.icon}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {(subtext || badge) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
          <span className={t.sub || 'text-slate-500'}>{subtext}</span>
          {badge && (
            <span className={`font-semibold ${t.accent}`}>{badge}</span>
          )}
        </div>
      )}
    </div>
  );
}
