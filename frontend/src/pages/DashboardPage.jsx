import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  FolderKanban,
  Activity,
  CheckSquare,
  AlertTriangle,
  Plus,
  RefreshCw,
  ArrowRight,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { dashboardApi } from '../api/dashboardApi';
import { canCreateProject } from '../utils/permissions';
import {
  formatDate,
  isOverdue,
  PRIORITY_BADGE_MAP,
  STATUS_BADGE_MAP,
} from '../utils/formatters';
import { Alert, Badge, Button, Card, EmptyState } from '../components/common/UI';
import { DashboardSkeleton } from '../components/common/Skeletons';
import StatCard from '../components/dashboard/StatCard';
import DistributionCard from '../components/dashboard/DistributionCard';
import TeamSummarySection from '../components/dashboard/TeamSummarySection';

export default function DashboardPage() {
  const { user } = useSelector((state) => state.auth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dashboardApi.getSummary();
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) return <DashboardSkeleton />;

  if (error && !data) {
    return (
      <Alert
        message={error}
        action={
          <Button size="sm" onClick={loadDashboard}>
            Retry
          </Button>
        }
      />
    );
  }

  const {
    summary,
    tasksByStatus,
    tasksByPriority,
    upcomingDueTasks,
    recentProjects,
    teamSummary,
  } = data;

  return (
    <div className="space-y-5">
      {error && (
        <Alert
          message={error}
          action={
            <Button variant="secondary" size="sm" onClick={loadDashboard}>
              Retry
            </Button>
          }
        />
      )}

      {/* BENTO ROW 1: Asymmetric Hero Tile (7 cols) + 2x2 KPI Bento Cluster (5 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7 relative overflow-hidden p-6 sm:p-7 flex flex-col justify-between gap-6 bg-gradient-to-br from-white via-white to-indigo-50/70 dark:from-[#111827] dark:via-[#111827] dark:to-indigo-950/40">
          <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-indigo-500/10 blur-2xl dark:bg-indigo-500/20" />

          <div className="relative space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/15 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/25">
                <Sparkles className="h-3.5 w-3.5" />
                {user?.role} Workspace
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={loadDashboard}
                disabled={loading}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Sync
              </Button>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Good to see you, {user?.name?.split(' ')[0]}
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-lg">
                You have <strong className="text-slate-800 dark:text-slate-200">{summary.myOpenTasks}</strong> open
                task{summary.myOpenTasks === 1 ? '' : 's'} assigned across{' '}
                <strong className="text-slate-800 dark:text-slate-200">{summary.activeProjects}</strong> active
                project{summary.activeProjects === 1 ? '' : 's'}.
              </p>
            </div>
          </div>

          {/* Completion Progress Bar + Quick Actions */}
          <div className="relative space-y-4">
            <div className="rounded-2xl bg-slate-50/90 p-3.5 ring-1 ring-slate-900/[0.04] dark:bg-white/[0.04] dark:ring-white/[0.06]">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Overall Workspace Completion
                </span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {summary.completionRate}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                  style={{ width: `${summary.completionRate}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link to="/tasks/new">
                <Button size="md">
                  <Plus className="h-4 w-4" />
                  New Task
                </Button>
              </Link>
              {canCreateProject(user) && (
                <Link to="/projects/new">
                  <Button variant="secondary" size="md">
                    <Plus className="h-4 w-4" />
                    New Project
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </Card>

        {/* 2x2 Bento Metric Cluster */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <StatCard
            label="Total Projects"
            value={summary.totalProjects}
            subtext={`${summary.totalTasks} total task(s)`}
            icon={FolderKanban}
            tone="bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
            to="/projects"
          />
          <StatCard
            label="Active Projects"
            value={summary.activeProjects}
            subtext="In progress"
            icon={Activity}
            tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
            to="/projects"
          />
          <StatCard
            label="My Open Tasks"
            value={summary.myOpenTasks}
            subtext={`${summary.myOverdueTasks} overdue`}
            icon={CheckSquare}
            tone="bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400"
            to="/my-tasks"
          />
          <StatCard
            label="Overdue Tasks"
            value={summary.overdueTasks}
            subtext="Needs attention"
            icon={AlertTriangle}
            tone="bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400"
            to="/tasks?overdue=true"
          />
        </div>
      </div>

      {/* BENTO ROW 2: Upcoming Tasks (7 cols) + Status Breakdown (5 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold tracking-tight">
                My Upcoming Due Tasks
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Nearest deadlines assigned to you
              </p>
            </div>
            <Link
              to="/my-tasks"
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {upcomingDueTasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="All caught up"
              description="Open tasks assigned to you with a due date will appear here."
            />
          ) : (
            <div className="space-y-2">
              {upcomingDueTasks.map((task) => {
                const overdue = isOverdue(task.dueDate, task.status);
                return (
                  <Link
                    key={task._id}
                    to={`/tasks/${task._id}`}
                    className="flex flex-col gap-2 rounded-2xl bg-slate-50/80 p-3.5 ring-1 ring-slate-900/[0.04] hover:bg-indigo-50/50 hover:ring-indigo-500/20 sm:flex-row sm:items-center sm:justify-between transition dark:bg-white/[0.03] dark:ring-white/[0.06] dark:hover:bg-white/[0.06]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{task.title}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        <span>{task.projectId?.name || 'Project'}</span>
                        <span>•</span>
                        <span
                          className={`inline-flex items-center gap-1 tabular-nums ${
                            overdue ? 'font-semibold text-rose-600 dark:text-rose-400' : ''
                          }`}
                        >
                          <Calendar className="h-3 w-3" />
                          {overdue ? 'Overdue: ' : 'Due '}
                          {formatDate(task.dueDate)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge color={PRIORITY_BADGE_MAP[task.priority]}>
                        {task.priority}
                      </Badge>
                      <Badge color={STATUS_BADGE_MAP[task.status]}>
                        {task.status}
                      </Badge>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        <DistributionCard
          className="lg:col-span-5"
          title="Tasks by Status"
          subtitle="Live workflow breakdown"
          counts={tasksByStatus}
        />
      </div>

      {/* BENTO ROW 3: Recent Projects (5 cols) + Priority Breakdown (7 cols) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="p-5 sm:p-6 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold tracking-tight">Recent Projects</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Latest workspace activity
              </p>
            </div>
            <Link
              to="/projects"
              className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition dark:bg-white/10 dark:text-slate-200"
            >
              All
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No projects yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentProjects.map((project) => {
                const { total, completed } = project.taskStats;
                const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
                return (
                  <Link
                    key={project._id}
                    to={`/projects/${project._id}`}
                    className="block rounded-2xl bg-slate-50/80 p-3.5 ring-1 ring-slate-900/[0.04] hover:bg-indigo-50/50 hover:ring-indigo-500/20 dark:bg-white/[0.03] dark:ring-white/[0.06] dark:hover:bg-white/[0.06] transition"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <p className="text-sm font-semibold truncate">{project.name}</p>
                      <Badge color={STATUS_BADGE_MAP[project.status]}>
                        {project.status}
                      </Badge>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
                      <span>
                        {completed}/{total} completed
                      </span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        <DistributionCard
          className="lg:col-span-7"
          title="Tasks by Priority"
          subtitle="Severity distribution across accessible tasks"
          counts={tasksByPriority}
        />
      </div>

      {/* BENTO ROW 4: Authorized Manager & Admin Team Summary */}
      <TeamSummarySection
        teamSummary={teamSummary}
        completionRate={summary.completionRate}
      />
    </div>
  );
}