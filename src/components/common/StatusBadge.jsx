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
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    dot: 'bg-emerald-500',
  },
  Inactive: {
    cls: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
  },
  Submitted: {
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Lock,
  },
  'Submitted & Locked': {
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Lock,
  },
  Resubmitted: {
    cls: 'bg-teal-50 text-teal-700 border-teal-200',
    icon: RefreshCw,
  },
  Unlocked: {
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: LockOpen,
  },
  Draft: {
    cls: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: FileEdit,
  },
  'Not Started': {
    cls: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: Clock,
  },
  Pending: {
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  Completed: {
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  Saved: {
    cls: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: CheckCircle2,
  },
  RM: {
    cls: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  SFG: {
    cls: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  'Initial Balance': {
    cls: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: MinusCircle,
  },
};

export function StatusBadge({ status, label, size = 'sm', className = '' }) {
  const cfg = STYLES[status] || {
    cls: 'bg-slate-100 text-slate-700 border-slate-200',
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
      className={`inline-flex items-center whitespace-nowrap rounded-full border font-semibold ${cfg.cls} ${sizeCls} ${className}`}
    >
      {cfg.dot && <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />}
      {Icon && <Icon className={size === 'xs' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />}
      <span>{label || status}</span>
    </span>
  );
}
