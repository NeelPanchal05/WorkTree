import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FolderKanban, Plus, Search, Users, Calendar } from 'lucide-react';
import { projectApi } from '../api/projectApi';
import { useDebounce } from '../hooks/useDebounce';
import { canCreateProject } from '../utils/permissions';
import { formatDate, PROJECT_STATUSES, STATUS_BADGE_MAP } from '../utils/formatters';
import { Alert, Badge, Button, Card, EmptyState } from '../components/common/UI';
import { CardGridSkeleton } from '../components/common/Skeletons';
import Pagination from '../components/common/Pagination';

export default function ProjectsListPage() {
  const { user } = useSelector((state) => state.auth);
  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 9, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(9);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit, sortBy, sortOrder };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (status) params.status = status;
      const res = await projectApi.list(params);
      setProjects(res.data.projects || []);
      setMeta(res.meta || { page: 1, limit, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, limit, sortBy, sortOrder, debouncedSearch, status]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {meta.total} accessible project{meta.total === 1 ? '' : 's'}
          </p>
        </div>
        {canCreateProject(user) && (
          <Link to="/projects/new">
            <Button className="w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              Create Project
            </Button>
          </Link>
        )}
      </div>

      <Card className="p-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search projects..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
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
          <option value="createdAt:desc">Newest First</option>
          <option value="updatedAt:desc">Recently Updated</option>
          <option value="dueDate:asc">Due Date (Soonest)</option>
          <option value="name:asc">Name (A–Z)</option>
        </select>
      </Card>

      <Alert
        message={error}
        action={
          <Button variant="secondary" size="sm" onClick={fetchProjects}>
            Retry
          </Button>
        }
      />

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description="Try adjusting your filters or create a new project to get started."
          action={
            canCreateProject(user) && (
              <Link to="/projects/new">
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  Create Project
                </Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => {
              const total = project.taskStats?.total || 0;
              const completed = project.taskStats?.completed || 0;
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

              return (
                <Link key={project._id} to={`/projects/${project._id}`}>
                  <Card className="h-full p-5 flex flex-col justify-between hover:border-indigo-400 dark:hover:border-indigo-500 transition">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-semibold text-base line-clamp-1">
                          {project.name}
                        </h3>
                        <Badge color={STATUS_BADGE_MAP[project.status]}>
                          {project.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[2.5rem]">
                        {project.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="mt-5 space-y-3">
                      <div>
                        <div className="flex justify-between text-xs text-slate-500 mb-1">
                          <span>Progress</span>
                          <span>
                            {completed}/{total} tasks ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-indigo-600 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {project.members?.length || 0} members
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          Due {formatDate(project.dueDate)}
                        </span>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>

          <Card className="overflow-hidden">
            <Pagination
              meta={meta}
              limitOptions={[9, 18, 36]}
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