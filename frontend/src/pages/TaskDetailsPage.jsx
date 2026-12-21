import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft,
  Edit3,
  Trash2,
  Send,
  Clock,
  MessageSquare,
  Tag,
  Calendar,
} from 'lucide-react';
import { taskApi } from '../api/taskApi';
import { notify } from '../features/ui/uiSlice';
import { canDeleteTask, canEditTask } from '../utils/permissions';
import {
  describeActivity,
  formatDate,
  formatDateTime,
  PRIORITY_BADGE_MAP,
  STATUS_BADGE_MAP,
  TASK_STATUSES,
} from '../utils/formatters';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Spinner,
} from '../components/common/UI';

export default function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusBusy, setStatusBusy] = useState(false);
  const [commentBusy, setCommentBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [taskRes, commentsRes, activityRes] = await Promise.all([
        taskApi.getById(id),
        taskApi.getComments(id),
        taskApi.getActivity(id),
      ]);
      setTask(taskRes.data.task);
      setComments(commentsRes.data.comments || []);
      setActivities(activityRes.data.activities || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleStatusChange = async (newStatus) => {
    setStatusBusy(true);
    try {
      const res = await taskApi.updateStatus(id, newStatus);
      setTask(res.data.task);
      const actRes = await taskApi.getActivity(id);
      setActivities(actRes.data.activities || []);
      dispatch(notify(`Status changed to ${newStatus}`, 'success'));
    } catch (err) {
      dispatch(notify(err.message, 'error'));
    } finally {
      setStatusBusy(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setCommentBusy(true);
    try {
      const res = await taskApi.addComment(id, commentText.trim());
      setComments((prev) => [...prev, res.data.comment]);
      setCommentText('');
      const actRes = await taskApi.getActivity(id);
      setActivities(actRes.data.activities || []);
      dispatch(notify('Comment posted', 'success'));
    } catch (err) {
      dispatch(notify(err.message, 'error'));
    } finally {
      setCommentBusy(false);
    }
  };

  const handleDeleteTask = async () => {
    setDeleting(true);
    try {
      await taskApi.remove(id);
      dispatch(notify('Task deleted', 'info'));
      navigate('/tasks');
    } catch (err) {
      dispatch(notify(err.message, 'error'));
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  if (loading) return <Spinner label="Loading task..." />;
  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/tasks" className="inline-flex items-center gap-1.5 text-sm text-indigo-600">
          <ArrowLeft className="h-4 w-4" /> Back to Tasks
        </Link>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      </div>
    );
  }

  const editable = canEditTask(user, task);
  const deletable = canDeleteTask(user, task);

  return (
    <div className="space-y-6">
      <Link
        to="/tasks"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Tasks
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Task Details & Comments */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <Link
                  to={`/projects/${task.projectId?._id}`}
                  className="text-xs font-medium text-indigo-600 hover:underline"
                >
                  {task.projectId?.name}
                </Link>
                <h1 className="text-2xl font-bold tracking-tight">{task.title}</h1>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {editable && (
                  <Link to={`/tasks/${task._id}/edit`}>
                    <Button variant="secondary" size="sm">
                      <Edit3 className="h-4 w-4" />
                      Edit
                    </Button>
                  </Link>
                )}
                {deletable && (
                  <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                )}
              </div>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
              {task.description || 'No description provided.'}
            </p>

            {task.labels?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Tag className="h-3.5 w-3.5 text-slate-400" />
                {task.labels.map((label) => (
                  <Badge key={label} color="slate">
                    {label}
                  </Badge>
                ))}
              </div>
            )}
          </Card>

          {/* Comments Section */}
          <Card className="p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <MessageSquare className="h-4 w-4 text-indigo-600" />
              Comments ({comments.length})
            </h2>

            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900"
              />
              <Button type="submit" loading={commentBusy} disabled={!commentText.trim()}>
                <Send className="h-4 w-4" />
                Post
              </Button>
            </form>

            {comments.length === 0 ? (
              <p className="text-sm text-slate-500 py-2">No comments yet.</p>
            ) : (
              <div className="space-y-3 pt-2">
                {comments.map((c) => (
                  <div
                    key={c._id}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold">{c.author?.name}</span>
                      <span className="text-slate-400">{formatDateTime(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                      {c.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Metadata & Activity Timeline */}
        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Task Details
            </h2>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Status</label>
                {editable ? (
                  <select
                    value={task.status}
                    disabled={statusBusy}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Badge color={STATUS_BADGE_MAP[task.status]}>{task.status}</Badge>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500">Priority</span>
                <Badge color={PRIORITY_BADGE_MAP[task.priority]}>{task.priority}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Assignee</span>
                <span className="font-medium">{task.assignedTo?.name || 'Unassigned'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Created By</span>
                <span className="font-medium">{task.createdBy?.name || '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Due Date</span>
                <span className="inline-flex items-center gap-1 font-medium">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {formatDate(task.dueDate)}
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-500">
              <Clock className="h-4 w-4" />
              Activity History
            </h2>

            {activities.length === 0 ? (
              <p className="text-xs text-slate-500">No activity recorded.</p>
            ) : (
              <ol className="relative border-l border-slate-200 dark:border-slate-800 ml-2 space-y-4">
                {activities.map((act) => (
                  <li key={act._id} className="ml-4">
                    <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border border-white bg-indigo-500 dark:border-slate-900" />
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      {describeActivity(act)}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {formatDateTime(act.createdAt)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteTask}
        loading={deleting}
        title="Delete Task"
        confirmText="Delete Task"
        message={`Are you sure you want to delete "${task.title}"? Its comments and activity log will also be removed.`}
      />
    </div>
  );
}