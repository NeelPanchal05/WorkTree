import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, Users } from 'lucide-react';
import { userApi } from '../api/userApi';
import { useDebounce } from '../hooks/useDebounce';
import { notify } from '../features/ui/uiSlice';
import { isAdmin } from '../utils/permissions';
import { formatDate, ROLE_BADGE_MAP, USER_ROLES } from '../utils/formatters';
import { Alert, Avatar, Badge, Button, Card, EmptyState } from '../components/common/UI';
import { TableSkeleton } from '../components/common/Skeletons';
import Pagination from '../components/common/Pagination';

export default function TeamManagementPage() {
  const dispatch = useDispatch();
  const { user: currentUser } = useSelector((state) => state.auth);
  const adminUser = isAdmin(currentUser);

  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, totalPages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit, sortBy, sortOrder };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.isActive = statusFilter;
      const res = await userApi.list(params);
      setUsers(res.data.users || []);
      setMeta(res.meta || { page: 1, limit, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, limit, sortBy, sortOrder, debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = async (userId, newRole) => {
    setBusyId(userId);
    try {
      const res = await userApi.changeRole(userId, newRole);
      setUsers((prev) => prev.map((u) => (u._id === userId ? res.data.user : u)));
      dispatch(notify(`Role updated to ${newRole}`, 'success'));
    } catch (err) {
      dispatch(notify(err.message, 'error'));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (targetUser) => {
    setBusyId(targetUser._id);
    try {
      const res = await userApi.changeStatus(targetUser._id, !targetUser.isActive);
      setUsers((prev) =>
        prev.map((u) => (u._id === targetUser._id ? res.data.user : u))
      );
      dispatch(
        notify(
          `User ${res.data.user.isActive ? 'activated' : 'deactivated'}`,
          'info'
        )
      );
    } catch (err) {
      dispatch(notify(err.message, 'error'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Team &amp; User Management</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {meta.total} member{meta.total === 1 ? '' : 's'} —{' '}
          {adminUser
            ? 'Manage organization roles and account access'
            : 'Directory of team members'}
        </p>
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
            placeholder="Search name or email..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All Roles</option>
          {USER_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="">All Statuses</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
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
          <option value="createdAt:desc">Newest Joined</option>
          <option value="name:asc">Name (A–Z)</option>
          <option value="role:asc">Role (A–Z)</option>
        </select>
      </Card>

      <Alert message={error} />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No users found" />
      ) : (
        <Card className="overflow-hidden">
          {/* Mobile Member Cards (< md) */}
          <div className="divide-y divide-slate-200 md:hidden dark:divide-slate-800">
            {users.map((u) => {
              const isSelf = String(u._id) === String(currentUser?._id);
              return (
                <div key={u._id} className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={u.name} src={u.avatar} size="md" />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">
                          {u.name}{' '}
                          {isSelf && <span className="text-xs text-indigo-600">(You)</span>}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{u.email}</p>
                      </div>
                    </div>
                    <Badge color={u.isActive ? 'emerald' : 'rose'}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {adminUser && !isSelf ? (
                      <select
                        value={u.role}
                        disabled={busyId === u._id}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        {USER_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Badge color={ROLE_BADGE_MAP[u.role]}>{u.role}</Badge>
                    )}

                    {adminUser && !isSelf && (
                      <Button
                        variant={u.isActive ? 'secondary' : 'primary'}
                        size="sm"
                        loading={busyId === u._id}
                        onClick={() => handleToggleStatus(u)}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table (md+) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  {adminUser && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {users.map((u) => {
                  const isSelf = String(u._id) === String(currentUser?._id);
                  return (
                    <tr key={u._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={u.name} src={u.avatar} size="sm" />
                          <div>
                            <p className="font-medium">
                              {u.name}{' '}
                              {isSelf && <span className="text-xs text-indigo-600">(You)</span>}
                            </p>
                            <p className="text-xs text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {adminUser && !isSelf ? (
                          <select
                            value={u.role}
                            disabled={busyId === u._id}
                            onChange={(e) => handleRoleChange(u._id, e.target.value)}
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                          >
                            {USER_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge color={ROLE_BADGE_MAP[u.role]}>{u.role}</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge color={u.isActive ? 'emerald' : 'rose'}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDate(u.createdAt)}
                      </td>
                      {adminUser && (
                        <td className="px-4 py-3 text-right">
                          {!isSelf && (
                            <Button
                              variant={u.isActive ? 'secondary' : 'primary'}
                              size="sm"
                              loading={busyId === u._id}
                              onClick={() => handleToggleStatus(u)}
                            >
                              {u.isActive ? 'Deactivate' : 'Activate'}
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            meta={meta}
            onPageChange={setPage}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        </Card>
      )}
    </div>
  );
}