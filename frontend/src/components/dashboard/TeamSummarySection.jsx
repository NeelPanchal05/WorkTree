import { Link } from 'react-router-dom';
import { Users, UserX, TrendingUp } from 'lucide-react';
import { getInitials, ROLE_BADGE_MAP, STATUS_BADGE_MAP } from '../../utils/formatters';
import { Badge, Card } from '../common/UI';

export default function TeamSummarySection({ teamSummary, completionRate }) {
  if (!teamSummary) return null;

  const { totalMembers, unassignedOpenTasks, projectsByStatus, workloadByMember } =
    teamSummary;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Team Summary</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Authorized Manager &amp; Admin workload overview
          </p>
        </div>
        <Link
          to="/team"
          className="text-xs font-medium text-indigo-600 hover:underline"
        >
          Manage Team
        </Link>
      </div>

      {/* Team Highlights */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4 flex items-center gap-3">
          <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600 dark:bg-indigo-950/60">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Team Members</p>
            <p className="text-xl font-bold">{totalMembers}</p>
          </div>
        </Card>

        <Link to="/tasks?assignedTo=unassigned">
          <Card className="p-4 flex items-center gap-3 hover:border-amber-300 transition">
            <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600 dark:bg-amber-950/60">
              <UserX className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Unassigned Open Tasks</p>
              <p className="text-xl font-bold">{unassignedOpenTasks}</p>
            </div>
          </Card>
        </Link>

        <Card className="p-4 flex items-center gap-3">
          <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/60">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Overall Completion</p>
            <p className="text-xl font-bold">{completionRate}%</p>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Member Workload Table */}
        <Card className="p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold mb-4">Workload by Team Member</h3>
          {workloadByMember.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No assigned tasks across your projects yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                  <tr>
                    <th className="pb-2.5 pr-4">Member</th>
                    <th className="pb-2.5 px-3 text-center">Open</th>
                    <th className="pb-2.5 px-3 text-center">Overdue</th>
                    <th className="pb-2.5 px-3 text-center">Completed</th>
                    <th className="pb-2.5 pl-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {workloadByMember.map((row) => (
                    <tr key={row.user._id}>
                      <td className="py-2.5 pr-4">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                            {getInitials(row.user.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">
                              {row.user.name}
                            </p>
                            <Badge color={ROLE_BADGE_MAP[row.user.role]}>
                              {row.user.role}
                            </Badge>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-indigo-600">
                        {row.openTasks}
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold">
                        <span
                          className={
                            row.overdueTasks > 0 ? 'text-rose-600' : 'text-slate-400'
                          }
                        >
                          {row.overdueTasks}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-emerald-600">
                        {row.completedTasks}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-medium text-slate-600 dark:text-slate-300">
                        {row.totalTasks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Project Status Breakdown */}
        <Card className="p-5 space-y-3 h-fit">
          <h3 className="text-sm font-semibold">Projects by Status</h3>
          <div className="space-y-2.5">
            {Object.entries(projectsByStatus || {}).map(([statusLabel, count]) => (
              <div
                key={statusLabel}
                className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 dark:border-slate-800"
              >
                <Badge color={STATUS_BADGE_MAP[statusLabel]}>{statusLabel}</Badge>
                <span className="text-sm font-bold tabular-nums">{count}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}