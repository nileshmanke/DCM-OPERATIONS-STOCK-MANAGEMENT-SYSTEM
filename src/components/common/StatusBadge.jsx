import React from 'react';
import {
  CheckCircle2,
  Clock,
  FileEdit,
  Lock,
  LockOpen,
  MinusCircle,
  RefreshCw,
} from 'lucide-react';

const STYLES = {
  Active: {
    cls: 'bg-emerald-500/12 text-emerald-800 border-emerald-400/40',
    dot: 'bg-emerald-500',
  },
  Inactive: {
    cls: 'bg-slate-500/10 text-slate-600 border-slate-300/60',
    dot: 'bg-slate-400',
  },
  Submitted: {
    cls: 'bg-emerald-500/12 text-emerald-800 border-emerald-400/40',
    icon: Lock,
  },
  'Submitted & Locked': {
    cls: 'bg-emerald-500/12 text-emerald-800 border-emerald-400/40',
    icon: Lock,
  },
  Resubmitted: {
    cls: 'bg-teal-500/12 text-teal-800 border-teal-400/40',
    icon: RefreshCw,
  },
  Unlocked: {
    cls: 'bg-amber-500/15 text-amber-900 border-amber-400/45',
    icon: LockOpen,
  },
  Draft: {
    cls: 'bg-sky-500/12 text-sky-800 border-sky-400/40',
    icon: FileEdit,
  },
  'Not Started': {
    cls: 'bg-white/60 text-slate-600 border-white/85',
    icon: Clock,
  },
  Pending: {
    cls: 'bg-amber-500/12 text-amber-800 border-amber-400/40',
    icon: Clock,
  },
  Completed: {
    cls: 'bg-emerald-500/12 text-emerald-800 border-emerald-400/40',
    icon: CheckCircle2,
  },
  Saved: {
    cls: 'bg-sky-500/12 text-sky-800 border-sky-400/40',
    icon: CheckCircle2,
  },
  RM: {
    cls: 'bg-blue-500/12 text-blue-800 border-blue-400/40',
  },
  SFG: {
    cls: 'bg-violet-500/12 text-violet-800 border-violet-400/40',
  },
  'Initial Balance': {
    cls: 'bg-white/60 text-slate-600 border-white/85',
    icon: MinusCircle,
  },
};

export function StatusBadge({ status, label, size = 'sm', className = '' }) {
  const cfg = STYLES[status] || {
    cls: 'bg-white/60 text-slate-700 border-white/80',
  };
  const Icon = cfg.icon;
  const sizeCls =
    size === 'xs'
      ? 'px-2 py-0.5 text-[11px] gap-1'
      : size === 'md'
        ? 'px-3 py-1 text-xs gap-1.5'
        : 'px-2.5 py-0.5 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border font-semibold backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] ${cfg.cls} ${sizeCls} ${className}`}
    >
      {cfg.dot && <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />}
      {Icon && <Icon className={size === 'xs' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />}
      <span>{label || status}</span>
    </span>
  );
}
