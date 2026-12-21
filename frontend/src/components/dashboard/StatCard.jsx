import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Card } from '../common/UI';

export default function StatCard({ label, value, subtext, icon: Icon, tone, to }) {
  const content = (
    <Card className="group p-4 sm:p-5 flex flex-col justify-between h-full hover:-translate-y-0.5 hover:shadow-md hover:ring-indigo-500/20 dark:hover:ring-indigo-400/30">
      <div className="flex items-center justify-between gap-2">
        {Icon && (
          <div className={`rounded-2xl p-2.5 ${tone}`}>
            <Icon className="h-4 w-4" />
          </div>
        )}
        {to && (
          <ArrowUpRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition dark:text-slate-600" />
        )}
      </div>

      <div className="mt-4">
        <p className="text-2xl sm:text-3xl font-bold tracking-tight tabular-nums">
          {value}
        </p>
        <p className="mt-0.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
        </p>
        {subtext && (
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {subtext}
          </p>
        )}
      </div>
    </Card>
  );

  return to ? <Link to={to} className="block h-full">{content}</Link> : content;
}