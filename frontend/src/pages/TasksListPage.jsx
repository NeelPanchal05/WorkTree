import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ListTodo, Plus, Calendar, ArrowUp, ArrowDown, User } from 'lucide-react';
import { taskApi } from '../api/taskApi';
import { projectApi } from '../api/projectApi';
import { useDebounce } from '../hooks/useDebounce';
import {
  formatDate,
  isOverdue,
  PRIORITY_BADGE_MAP,
  STATUS_BADGE_MAP,
} from '../utils/formatters';
import { Alert, Badge, Button, Card, EmptyState } from '../components/common/UI';
import { TableSkeleton } from '../components/common/Skeletons';
import Pagination from '../components/common/Pagination';
import TaskFilters from '../components/tasks/TaskFilters';

export default function TasksListPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(
    () => ({
      search: searchParams.get('search') || '',
      projectId: searchParams.get('projectId') || '',
      status: searchParams.get('status') || '',
      priority: searchParams.get('priority') || '',
      assignedTo: searchParams.get('assignedTo') || '',
      label: searchParams.get('label') || '',
      dueAfter: searchParams.get('dueAfter') || '',
      dueBefore: searchParams.get('dueBefore') || '',
      overdue: searchParams.get('overdue') || '',
      sortBy: searchParams.get('sortBy') || 'createdAt',
      sortOrder: searchParams.get('sortOrder') || 'desc',
      page: Number(searchParams.get('page')) || 1,
      limit: Number(searchParams.get('limit')) || 10,
    }),
    [searchParams]
  );

  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebounce(searchInput, 300);

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  useEffect(() => {
    if (debouncedSearch.trim() === filters.search) return;
    const next = new URLSearchParams(searchParams);
    if (debouncedSearch.trim()) {
      next.set('search', debouncedSearch.trim());
    } else {
      next.delete('search');
    }
    next.set('page', '1');
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, filters.search, searchParams, setSearchParams]);

  useEffect(() => {
    projectApi
      .list({ limit: 100 })
      .then((res) => setProjects(res.data.projects || []))
      .catch(() => {});
  }, []);

  const assignees = useMemo(() => {
    const sourceProjects = filters.projectId
      ? projects.filter((p) => String(p._id) === String(filters.projectId))
      : projects;

    const map = new Map();
    for (const p of sourceProjects) {
      if (p.owner?._id) map.set(String(p.owner._id), p.owner);
      for (const m of p.members || []) {
        if (m?._id) map.set(String(m._id), m);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [projects, filters.projectId]);

  const updateParam = (key, value, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    if (value !== '' && value !== null && value !== undefined) {
      next.set(key, String(value));
    } else {
      next.delete(key);
    }
    if (resetPage) next.set('page', '1');
    setSearchParams(next);
  };

  const handleReset = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const handleColumnSort = (column) => {
    const next = new URLSearchParams(searchParams);
    if (filters.sortBy === column) {
      next.set('sortOrder', filters.sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      next.set('sortBy', column);
      next.set('sortOrder', column === 'dueDate' || column === 'title' ? 'asc' : 'desc');
    }
    next.set('page', '1');
    setSearchParams(next);
  };

  const activeFilterCount = [
    filters.search,
    filters.projectId,
    filters.status,
    filters.priority,
    filters.assignedTo,
    filters.label,
    filters.dueAfter,
    filters.dueBefore,
    filters.overdue,
  ].filter(Boolean).length;

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: filters.page,
        limit: filters.limit,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      };
      if (filters.search) params.search = filters.search;
      if (filters.projectId) params.projectId = filters.projectId;
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.assignedTo) params.assignedTo = filters.assignedTo;
      if (filters.label) params.label = filters.label;
      if (filters.dueAfter) params.dueAfter = filters.dueAfter;
      if (filters.dueBefore) params.dueBefore = filters.dueBefore;
      if (filters.overdue === 'true') params.overdue = 'true';

      const res = await taskApi.list(params);
      setTasks(res.data.tasks || []);
      setMeta(res.meta || { page: 1, limit: filters.limit, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const renderSortIcon = (col) => {
    if (filters.sortBy !== col) return null;
    return filters.sortOrder === 'asc' ? (
      <ArrowUp className="inline h-3 w-3 ml-1" />
    ) : (
      <ArrowDown className="inline h-3 w-3 ml-1" />
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">All Tasks</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {meta.total} task{meta.total === 1 ? '' : 's'} matching current criteria
          </p>
        </div>
        <Link to="/tasks/new">
          <Button className="w-full sm:w-auto">
            <Plus className="h-4 w-4" />
            Create Task
          </Button>
        </Link>
      </div>

      <TaskFilters
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        filters={filters}
        onFilterChange={(key, value) => updateParam(key, value, true)}
        onReset={handleReset}
        projects={projects}
        assignees={assignees}
        activeFilterCount={activeFilterCount}
      />

      <Alert
        message={error}
        action={
          <Button variant="secondary" size="sm" onClick={fetchTasks}>
            Retry
          </Button>
        }
      />

      {loading ? (
        <TableSkeleton rows={6} />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title="No tasks match your filters"
          description="Try clearing or adjusting your active filters, or create a new task."
          action={
            activeFilterCount > 0 ? (
              <Button variant="secondary" size="sm" onClick={handleReset}>
                Clear All Filters
              </Button>
            ) : (
              <Link to="/tasks/new">
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  Create Task
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden">
          {/* Mobile Card List (< md) */}
          <div className="divide-y divide-slate-200 md:hidden dark:divide-slate-800">
            {tasks.map((task) => {
              const overdue = isOverdue(task.dueDate, task.status);
              return (
                <Link
                  key={task._id}
                  to={`/tasks/${task._id}`}
                  className="block p-4 space-y-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-indigo-600 truncate">
                        {task.projectId?.name || 'Project'}
                      </p>
                      <p className="font-semibold text-sm">{task.title}</p>
                    </div>
                    <Badge color={STATUS_BADGE_MAP[task.status]}>{task.status}</Badge>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <Badge color={PRIORITY_BADGE_MAP[task.priority]}>
                        {task.priority}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <User className="h-3 w-3" />
                        {task.assignedTo?.name || 'Unassigned'}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        overdue ? 'font-semibold text-rose-600' : 'text-slate-500'
                      }`}
                    >
                      <Calendar className="h-3 w-3" />
                      {formatDate(task.dueDate)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Tablet / Desktop Table (md+) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
                <tr>
                  <th
                    className="px-4 py-3 cursor-pointer hover:text-indigo-600 select-none"
                    onClick={() => handleColumnSort('title')}
                  >
                    Task {renderSortIcon('title')}
                  </th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th
                    className="px-4 py-3 cursor-pointer hover:text-indigo-600 select-none"
                    onClick={() => handleColumnSort('priority')}
                  >
                    Priority {renderSortIcon('priority')}
                  </th>
                  <th
                    className="px-4 py-3 cursor-pointer hover:text-indigo-600 select-none"
                    onClick={() => handleColumnSort('status')}
                  >
                    Status {renderSortIcon('status')}
                  </th>
                  <th
                    className="px-4 py-3 cursor-pointer hover:text-indigo-600 select-none"
                    onClick={() => handleColumnSort('dueDate')}
                  >
                    Due Date {renderSortIcon('dueDate')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {tasks.map((task) => {
                  const overdue = isOverdue(task.dueDate, task.status);
                  return (
                    <tr
                      key={task._id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="px-4 py-3">
                        <Link
                          to={`/tasks/${task._id}`}
                          className="font-medium hover:text-indigo-600 transition block"
                        >
                          {task.title}
                        </Link>
                        {task.labels?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {task.labels.slice(0, 3).map((lbl) => (
                              <span
                                key={lbl}
                                className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                              >
                                {lbl}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                        {task.projectId?.name || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {task.assignedTo?.name || 'Unassigned'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge color={PRIORITY_BADGE_MAP[task.priority]}>
                          {task.priority}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge color={STATUS_BADGE_MAP[task.status]}>
                          {task.status}
                        </Badge>
                      </td>
                      <td
                        className={`px-4 py-3 text-xs whitespace-nowrap ${
                          overdue ? 'font-semibold text-rose-600' : 'text-slate-500'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDate(task.dueDate)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            meta={meta}
            onPageChange={(newPage) => updateParam('page', newPage, false)}
            onLimitChange={(newLimit) => updateParam('limit', newLimit, true)}
          />
        </Card>
      )}
    </div>
  );
}