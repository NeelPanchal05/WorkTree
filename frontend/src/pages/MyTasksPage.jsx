import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Plus, Calendar, Search } from 'lucide-react';
import { taskApi } from '../api/taskApi';
import { useDebounce } from '../hooks/useDebounce';
import {
  formatDate,
  isOverdue,
  PRIORITY_BADGE_MAP,
  STATUS_BADGE_MAP,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../utils/formatters';
import { Badge, Button, Card, EmptyState, Spinner } from '../components/common/UI';
import Pagination from '../components/common/Pagination';

export default function MyTasksPage() {
  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortBy, setSortBy] = useState('dueDate');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadMyTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { assignedTo: 'me', page, limit, sortBy, sortOrder };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;

      const res = await taskApi.list(params);
      setTasks(res.data.tasks || []);
      setMeta(res.meta || { page: 1, limit, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, limit, sortBy, sortOrder, debouncedSearch, statusFilter, priorityFilter]);

  useEffect(() => {
    loadMyTasks();
  }, [loadMyTasks]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Tasks</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {meta.total} task{meta.total === 1 ? '' : 's'} assigned to you
          </p>
        </div>
        <Link to="/tasks/new">
          <Button size="sm">
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        </Link>
      </div>

      <Card className="p-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search my tasks..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All Statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All Priorities</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          value={`${sortBy}:${sortOrder}`}
          onChange={(e) => {
            const [field, order] = e.target.value.split(':');
            setSortBy(field);
            setSortOrder(order);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="dueDate:asc">Due Date (Soonest)</option>
          <option value="dueDate:desc">Due Date (Latest)</option>
          <option value="priority:desc">Priority (Highest)</option>
          <option value="createdAt:desc">Newest First</option>
        </select>
      </Card>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Spinner label="Loading your tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No assigned tasks found"
          description="Tasks assigned to you matching the current filters will appear here."
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tasks.map((task) => {
              const overdue = isOverdue(task.dueDate, task.status);
              return (
                <Link key={task._id} to={`/tasks/${task._id}`}>
                  <Card className="p-5 hover:border-indigo-400 transition space-y-3 h-full">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-indigo-600">
                          {task.projectId?.name}
                        </p>
                        <h3 className="font-semibold text-base truncate">{task.title}</h3>
                      </div>
                      <Badge color={STATUS_BADGE_MAP[task.status]}>{task.status}</Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <Badge color={PRIORITY_BADGE_MAP[task.priority]}>
                        {task.priority}
                      </Badge>
                      <span
                        className={`inline-flex items-center gap-1 ${
                          overdue ? 'font-semibold text-rose-600' : 'text-slate-500'
                        }`}
                      >
                        <Calendar className="h-3.5 w-3.5" />
                        Due {formatDate(task.dueDate)}
                      </span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>

          <Card className="overflow-hidden">
            <Pagination
              meta={meta}
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          </Card>
        </div>
      )}
    </div>
  );
}