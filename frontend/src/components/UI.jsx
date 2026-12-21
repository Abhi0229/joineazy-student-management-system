import { Loader2, X } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-slate-500">
      <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export function StatusBadge({ status }) {
  const config = {
    confirmed: { label: 'Confirmed', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    accepted: { label: 'Accepted', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
    leader: { label: 'Leader', className: 'bg-indigo-50 text-indigo-700 ring-indigo-200' },
    member: { label: 'Member', className: 'bg-slate-100 text-slate-700 ring-slate-200' },
    pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700 ring-amber-200' },
    partial: { label: 'In Progress', className: 'bg-sky-50 text-sky-700 ring-sky-200' },
    reverted: { label: 'Reverted', className: 'bg-orange-50 text-orange-700 ring-orange-200' },
    declined: { label: 'Declined', className: 'bg-rose-50 text-rose-700 ring-rose-200' },
    no_group: { label: 'No Group', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
    overdue: { label: 'Past Due', className: 'bg-rose-50 text-rose-700 ring-rose-200' },
    all: { label: 'All Students', className: 'bg-indigo-50 text-indigo-700 ring-indigo-200' },
    specific: { label: 'Specific Groups', className: 'bg-violet-50 text-violet-700 ring-violet-200' },
  };
  const item = config[status] || {
    label: status,
    className: 'bg-slate-100 text-slate-700 ring-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${item.className}`}
    >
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
          <span className="font-medium text-slate-700">{label}</span>
          <span className="font-semibold text-slate-900">{sublabel ?? `${clamped}%`}</span>
        </div>
      )}
      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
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
    indigo: 'bg-indigo-50 text-brand-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    slate: 'bg-slate-100 text-slate-700',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
        </div>
        {Icon && (
          <div className={`rounded-xl p-2.5 ${tones[tone] || tones.indigo}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 rounded-xl bg-slate-100 p-3 text-slate-500">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className={`max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-2xl bg-white shadow-xl`}>
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold text-slate-900">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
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
