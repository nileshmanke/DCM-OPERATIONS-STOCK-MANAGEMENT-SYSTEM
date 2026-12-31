import React from 'react';

const TONES = {
  emerald: {
    card: 'bg-gradient-to-br from-emerald-200/35 via-white/65 to-white/50 border-white/85',
    icon: 'bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-[0_6px_14px_-3px_rgba(16,185,129,0.5),inset_0_1px_0_rgba(255,255,255,0.5)]',
    value: 'text-slate-900',
    accent: 'text-emerald-700',
  },
  navy: {
    card: 'glass-hero-dark text-white',
    icon: 'bg-white/15 text-emerald-300 border border-white/20 backdrop-blur-md',
    value: 'text-white',
    accent: 'text-emerald-300',
    sub: 'text-slate-300/90',
    label: 'text-slate-300/85',
  },
  blue: {
    card: 'bg-gradient-to-br from-sky-200/40 via-white/65 to-white/50 border-white/85',
    icon: 'bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-[0_6px_14px_-3px_rgba(37,99,235,0.45),inset_0_1px_0_rgba(255,255,255,0.5)]',
    value: 'text-slate-900',
    accent: 'text-blue-700',
  },
  amber: {
    card: 'bg-gradient-to-br from-amber-200/40 via-white/65 to-white/50 border-white/85',
    icon: 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-[0_6px_14px_-3px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.5)]',
    value: 'text-slate-900',
    accent: 'text-amber-700',
  },
  rose: {
    card: 'bg-gradient-to-br from-rose-200/38 via-white/65 to-white/50 border-white/85',
    icon: 'bg-gradient-to-br from-rose-400 to-rose-600 text-white shadow-[0_6px_14px_-3px_rgba(225,29,72,0.45),inset_0_1px_0_rgba(255,255,255,0.5)]',
    value: 'text-slate-900',
    accent: 'text-rose-700',
  },
  violet: {
    card: 'bg-gradient-to-br from-violet-200/38 via-white/65 to-white/50 border-white/85',
    icon: 'bg-gradient-to-br from-violet-400 to-purple-600 text-white shadow-[0_6px_14px_-3px_rgba(124,58,237,0.45),inset_0_1px_0_rgba(255,255,255,0.5)]',
    value: 'text-slate-900',
    accent: 'text-violet-700',
  },
  slate: {
    card: 'bg-gradient-to-br from-white/75 via-white/58 to-slate-100/45 border-white/85',
    icon: 'bg-gradient-to-br from-slate-600 to-slate-800 text-white shadow-[0_6px_14px_-3px_rgba(15,23,42,0.35),inset_0_1px_0_rgba(255,255,255,0.35)]',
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
  const isNavy = tone === 'navy';

  return (
    <div
      onClick={onClick}
      className={`rounded-[24px] border p-4 backdrop-blur-2xl transition-all duration-300 ${
        isNavy
          ? t.card
          : `${t.card} shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_10px_28px_-8px_rgba(15,23,42,0.08)]`
      } ${clickable ? 'cursor-pointer hover:-translate-y-1 hover:shadow-[0_18px_38px_-10px_rgba(15,23,42,0.14)]' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-[10px] font-bold uppercase tracking-wider ${t.label || 'text-slate-500'}`}>
            {label}
          </p>
          <p className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${t.value}`}>
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ${t.icon}`}>
            <Icon className="h-[18px] w-[18px]" />
          </div>
        )}
      </div>
      {(subtext || badge) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs font-medium">
          <span className={t.sub || 'text-slate-500'}>{subtext}</span>
          {badge && (
            <span className={`font-semibold ${t.accent}`}>{badge}</span>
          )}
        </div>
      )}
    </div>
  );
}
