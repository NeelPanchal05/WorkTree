import { Card } from '../common/UI';

const BAR_COLORS = {
  // Statuses
  Todo: 'bg-slate-400 dark:bg-slate-500',
  'In Progress': 'bg-indigo-500',
  Review: 'bg-purple-500',
  Completed: 'bg-emerald-500',
  Cancelled: 'bg-rose-400',
  // Priorities
  Low: 'bg-slate-400 dark:bg-slate-500',
  Medium: 'bg-sky-500',
  High: 'bg-amber-500',
  Critical: 'bg-rose-500',
};

export default function DistributionCard({ title, subtitle, counts = {}, className = '' }) {
  const entries = Object.entries(counts);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);

  return (
    <Card className={`p-5 sm:p-6 flex flex-col justify-between gap-5 ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight">{title}</h2>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 tabular-nums dark:bg-white/10 dark:text-slate-200">
          {total} total
        </span>
      </div>

      {/* Stacked Bento Bar */}
      <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden flex gap-0.5 p-0.5">
        {total === 0 ? (
          <div className="h-full w-full rounded-full bg-slate-200/70 dark:bg-white/5" />
        ) : (
          entries.map(([label, count]) => {
            if (!count) return null;
            const width = (count / total) * 100;
            return (
              <div
                key={label}
                title={`${label}: ${count}`}
                className={`h-full first:rounded-l-full last:rounded-r-full transition-all duration-300 ${
                  BAR_COLORS[label] || 'bg-indigo-500'
                }`}
                style={{ width: `${width}%` }}
              />
            );
          })
        )}
      </div>

      {/* Bento Metric Pills */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {entries.map(([label, count]) => {
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <div
              key={label}
              className="rounded-2xl bg-slate-50/90 p-3 ring-1 ring-slate-900/[0.04] dark:bg-white/[0.03] dark:ring-white/[0.06]"
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span
                  className={`h-2 w-2 rounded-full ${BAR_COLORS[label] || 'bg-indigo-500'}`}
                />
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                  {label}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span className="text-lg font-bold">{count}</span>
                <span className="text-[11px] text-slate-400">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}