import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft,
  Edit3,
  Trash2,
  Plus,
  UserPlus,
  UserMinus,
  Calendar,
  ListTodo,
} from 'lucide-react';
import { projectApi } from '../api/projectApi';
import { taskApi } from '../api/taskApi';
import { userApi } from '../api/userApi';
import { notify } from '../features/ui/uiSlice';
import { canManageProject } from '../utils/permissions';
import {
  formatDate,
  PRIORITY_BADGE_MAP,
  ROLE_BADGE_MAP,
  STATUS_BADGE_MAP,
} from '../utils/formatters';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Spinner,
} from '../components/common/UI';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [memberBusy, setMemberBusy] = useState(false);

  const fetchDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [projRes, tasksRes] = await Promise.all([
        projectApi.getById(id),
        taskApi.list({ projectId: id, limit: 50 }),
      ]);
      const loadedProject = projRes.data.project;
      setProject(loadedProject);
      setTasks(tasksRes.data.tasks || []);

      if (canManageProject(user, loadedProject)) {
        const usersRes = await userApi.list({ isActive: 'true', limit: 100 });
        setAllUsers(usersRes.data.users || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const handleDeleteProject = async () => {
    setDeleting(true);
    try {
      const res = await projectApi.remove(id);
      dispatch(
        notify(
          `Project deleted (${res.data.deletedTasksCount} associated task(s) removed).`,
          'info'
        )
      );
      navigate('/projects');
    } catch (err) {
      dispatch(notify(err.message, 'error'));
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  const handleAddMember = async () => {
    if (!selectedUserId) return;
    setMemberBusy(true);
    try {
      const res = await projectApi.addMembers(id, { userId: selectedUserId });
      setProject((prev) => ({ ...prev, members: res.data.project.members }));
      setSelectedUserId('');
      dispatch(notify('Member added to project', 'success'));
    } catch (err) {
      dispatch(notify(err.message, 'error'));
    } finally {
      setMemberBusy(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    setMemberBusy(true);
    try {
      const res = await projectApi.removeMember(id, memberId);
      setProject((prev) => ({ ...prev, members: res.data.project.members }));
      dispatch(notify('Member removed from project', 'info'));
      fetchDetails();
    } catch (err) {
      dispatch(notify(err.message, 'error'));
    } finally {
      setMemberBusy(false);
    }
  };

  if (loading) return <Spinner label="Loading project details..." />;
  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-indigo-600">
          <ArrowLeft className="h-4 w-4" /> Back to Projects
        </Link>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      </div>
    );
  }

  const canManage = canManageProject(user, project);
  const memberIds = new Set((project.members || []).map((m) => String(m._id)));
  const availableToAdd = allUsers.filter((u) => !memberIds.has(String(u._id)));

  return (
    <div className="space-y-6">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Projects
      </Link>

      {/* Header */}
      <Card className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
              <Badge color={STATUS_BADGE_MAP[project.status]}>{project.status}</Badge>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
              {project.description || 'No description provided.'}
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-500">
              <span>
                Owner: <strong className="text-slate-800 dark:text-slate-200">{project.owner?.name}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Start: {formatDate(project.startDate)} • Due: {formatDate(project.dueDate)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Link to={`/tasks/new?projectId=${project._id}`}>
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Add Task
              </Button>
            </Link>
            {canManage && (
              <>
                <Link to={`/projects/${project._id}/edit`}>
                  <Button variant="secondary" size="sm">
                    <Edit3 className="h-4 w-4" />
                    Edit
                  </Button>
                </Link>
                <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Project Task List */}
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">Project Tasks ({tasks.length})</h2>
            <Link
              to={`/tasks?projectId=${project._id}`}
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              Filter in All Tasks
            </Link>
          </div>

          {tasks.length === 0 ? (
            <EmptyState
              icon={ListTodo}
              title="No tasks yet"
              description="Create the first task for this project."
              action={
                <Link to={`/tasks/new?projectId=${project._id}`}>
                  <Button size="sm">
                    <Plus className="h-4 w-4" />
                    Create Task
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {tasks.map((task) => (
                <Link
                  key={task._id}
                  to={`/tasks/${task._id}`}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 rounded-lg transition"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{task.title}</p>
                    <p className="text-xs text-slate-500">
                      Assignee: {task.assignedTo?.name || 'Unassigned'} • Due {formatDate(task.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge color={PRIORITY_BADGE_MAP[task.priority]}>{task.priority}</Badge>
                    <Badge color={STATUS_BADGE_MAP[task.status]}>{task.status}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Project Members Panel */}
        <Card className="p-5 space-y-4 h-fit">
          <h2 className="text-base font-semibold">
            Team Members ({project.members?.length || 0})
          </h2>

          {canManage && availableToAdd.length > 0 && (
            <div className="flex gap-2">
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Select user to add...</option>
                {availableToAdd.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                onClick={handleAddMember}
                loading={memberBusy}
                disabled={!selectedUserId}
              >
                <UserPlus className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}

          <div className="space-y-2.5">
            {(project.members || []).map((member) => {
              const isOwner = String(member._id) === String(project.owner?._id);
              return (
                <div
                  key={member._id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-2.5 dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {member.name}{' '}
                      {isOwner && (
                        <span className="text-xs font-normal text-indigo-600">(Owner)</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{member.email}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge color={ROLE_BADGE_MAP[member.role]}>{member.role}</Badge>
                    {canManage && !isOwner && (
                      <button
                        type="button"
                        disabled={memberBusy}
                        onClick={() => handleRemoveMember(member._id)}
                        className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950"
                        title="Remove member"
                      >
                        <UserMinus className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteProject}
        loading={deleting}
        title="Delete Project"
        confirmText="Delete Project"
        message={`Deleting "${project.name}" will permanently delete all ${tasks.length} task(s), comments, and activity history inside it. This action cannot be undone.`}
      />
    </div>
  );
}