import { Loader2, X } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-16 text-slate-500">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 ring-1 ring-indigo-100">
        <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
      </div>
      <span className="text-sm font-medium text-slate-600">{label}</span>
    </div>
  );
}

export function StatusBadge({ status }) {
  const config = {
    confirmed: {
      label: 'Confirmed',
      dot: 'bg-emerald-500',
      className: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
    },
    accepted: {
      label: 'Accepted',
      dot: 'bg-emerald-500',
      className: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
    },
    leader: {
      label: 'Leader',
      dot: 'bg-brand-600',
      className: 'bg-indigo-50 text-brand-700 ring-indigo-200/80',
    },
    member: {
      label: 'Member',
      dot: 'bg-slate-400',
      className: 'bg-slate-100 text-slate-700 ring-slate-200/80',
    },
    pending: {
      label: 'Pending',
      dot: 'bg-amber-500',
      className: 'bg-amber-50 text-amber-700 ring-amber-200/80',
    },
    partial: {
      label: 'In Progress',
      dot: 'bg-sky-500',
      className: 'bg-sky-50 text-sky-700 ring-sky-200/80',
    },
    reverted: {
      label: 'Reverted',
      dot: 'bg-orange-500',
      className: 'bg-orange-50 text-orange-700 ring-orange-200/80',
    },
    declined: {
      label: 'Declined',
      dot: 'bg-rose-500',
      className: 'bg-rose-50 text-rose-700 ring-rose-200/80',
    },
    no_group: {
      label: 'No Group',
      dot: 'bg-slate-400',
      className: 'bg-slate-100 text-slate-600 ring-slate-200/80',
    },
    overdue: {
      label: 'Past Due',
      dot: 'bg-rose-500',
      className: 'bg-rose-50 text-rose-700 ring-rose-200/80',
    },
    all: {
      label: 'All Students',
      dot: 'bg-brand-500',
      className: 'bg-indigo-50 text-brand-700 ring-indigo-200/80',
    },
    specific: {
      label: 'Specific Groups',
      dot: 'bg-violet-500',
      className: 'bg-violet-50 text-violet-700 ring-violet-200/80',
    },
  };
  const item = config[status] || {
    label: status,
    dot: 'bg-slate-400',
    className: 'bg-slate-100 text-slate-700 ring-slate-200/80',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${item.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} aria-hidden="true" />
      {item.label}
    </span>
  );
}

export function ProgressBar({ value = 0, label, sublabel, color = 'indigo' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const barColor =
    color === 'emerald' || clamped === 100
      ? 'bg-emerald-500'
      : color === 'amber'
        ? 'bg-amber-500'
        : 'bg-brand-600';

  return (
    <div className="w-full">
      {(label || sublabel) && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-600">{label}</span>
          <span className="font-semibold tabular-nums text-slate-900">
            {sublabel ?? `${clamped}%`}
          </span>
        </div>
      )}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/70"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function StatCard({ title, value, helper, icon: Icon, tone = 'indigo' }) {
  const tones = {
    indigo: 'bg-indigo-50 text-brand-600 ring-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    amber: 'bg-amber-50 text-amber-600 ring-amber-100',
    slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  };

  return (
    <div className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-slate-300 hover:shadow-[0_4px_12px_rgba(15,23,42,0.05)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-slate-900">
            {value}
          </p>
          {helper && <p className="mt-1.5 text-xs text-slate-500">{helper}</p>}
        </div>
        {Icon && (
          <div className={`shrink-0 rounded-xl p-2.5 ring-1 ring-inset ${tones[tone] || tones.indigo}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      {Icon && (
        <div className="mb-3.5 rounded-2xl bg-slate-100 p-3.5 text-slate-500 ring-1 ring-inset ring-slate-200">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
    >
      {message}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className={`max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl`}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold tracking-tight text-slate-900">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
