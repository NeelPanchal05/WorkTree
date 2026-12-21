import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft } from 'lucide-react';
import { projectApi } from '../api/projectApi';
import { taskApi } from '../api/taskApi';
import { notify } from '../features/ui/uiSlice';
import { canReassignTask } from '../utils/permissions';
import { TASK_PRIORITIES, TASK_STATUSES, toDateInputValue } from '../utils/formatters';
import { Button, Card, Input, Select, Spinner, Textarea } from '../components/common/UI';

const taskSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(160),
  description: z.string().trim().max(3000).optional().default(''),
  projectId: z.string().min(1, 'Please select a project'),
  assignedTo: z.string().optional().default(''),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']).default('Medium'),
  status: z.enum(['Todo', 'In Progress', 'Review', 'Completed', 'Cancelled']).default('Todo'),
  dueDate: z.string().optional().default(''),
  labelsText: z.string().optional().default(''),
});

export default function TaskFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const [projects, setProjects] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      projectId: searchParams.get('projectId') || '',
      assignedTo: '',
      priority: 'Medium',
      status: 'Todo',
      dueDate: '',
      labelsText: '',
    },
  });

  const selectedProjectId = watch('projectId');
  const selectedProject = projects.find((p) => String(p._id) === String(selectedProjectId));
  const projectMembers = selectedProject?.members || [];
  const allowAssignOthers = canReassignTask(user);

  useEffect(() => {
    const loadInit = async () => {
      try {
        const projRes = await projectApi.list({ limit: 100 });
        setProjects(projRes.data.projects || []);

        if (isEdit) {
          const taskRes = await taskApi.getById(id);
          const t = taskRes.data.task;
          reset({
            title: t.title,
            description: t.description || '',
            projectId: t.projectId?._id || t.projectId || '',
            assignedTo: t.assignedTo?._id || '',
            priority: t.priority,
            status: t.status,
            dueDate: toDateInputValue(t.dueDate),
            labelsText: (t.labels || []).join(', '),
          });
        }
      } catch (err) {
        setApiError(err.message);
      } finally {
        setLoadingInit(false);
      }
    };
    loadInit();
  }, [id, isEdit, reset]);

  const onSubmit = async (values) => {
    setSubmitting(true);
    setApiError(null);
    try {
      const labels = values.labelsText
        ? values.labelsText
            .split(',')
            .map((l) => l.trim())
            .filter(Boolean)
        : [];

      const basePayload = {
        title: values.title,
        description: values.description,
        priority: values.priority,
        status: values.status,
        dueDate: values.dueDate || null,
        labels,
      };

      if (isEdit) {
        if (allowAssignOthers) {
          basePayload.assignedTo = values.assignedTo || null;
        }
        await taskApi.update(id, basePayload);
        dispatch(notify('Task updated successfully', 'success'));
        navigate(`/tasks/${id}`);
      } else {
        const res = await taskApi.create({
          ...basePayload,
          projectId: values.projectId,
          assignedTo: values.assignedTo || null,
        });
        dispatch(notify('Task created successfully', 'success'));
        navigate(`/tasks/${res.data.task._id}`);
      }
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) return <Spinner label="Loading form..." />;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        to={isEdit ? `/tasks/${id}` : '/tasks'}
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Link>

      <Card className="p-6 sm:p-8">
        <h1 className="text-xl font-bold mb-6">
          {isEdit ? 'Edit Task' : 'Create New Task'}
        </h1>

        {apiError && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Input
            label="Task Title"
            placeholder="e.g., Implement JWT Refresh Token Flow"
            error={errors.title?.message}
            {...register('title')}
          />

          <Textarea
            label="Description"
            placeholder="Add acceptance criteria, context, or technical notes..."
            rows={4}
            error={errors.description?.message}
            {...register('description')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Project"
              disabled={isEdit}
              error={errors.projectId?.message}
              {...register('projectId', {
                onChange: () => {
                  if (!isEdit) setValue('assignedTo', '');
                },
              })}
            >
              <option value="">Select a project...</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </Select>

            <Select
              label="Assignee (Project Members Only)"
              disabled={!selectedProjectId || (isEdit && !allowAssignOthers)}
              error={errors.assignedTo?.message}
              {...register('assignedTo')}
            >
              <option value="">Unassigned</option>
              {projectMembers
                .filter((m) => allowAssignOthers || String(m._id) === String(user?._id))
                .map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.role})
                  </option>
                ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select label="Priority" error={errors.priority?.message} {...register('priority')}>
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
            <Select label="Status" error={errors.status?.message} {...register('status')}>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Input
              label="Due Date"
              type="date"
              error={errors.dueDate?.message}
              {...register('dueDate')}
            />
          </div>

          <Input
            label="Labels (comma-separated)"
            placeholder="backend, urgent, sprint-2"
            error={errors.labelsText?.message}
            {...register('labelsText')}
          />

          <div className="flex justify-end gap-3 pt-2">
            <Link to={isEdit ? `/tasks/${id}` : '/tasks'}>
              <Button variant="secondary">Cancel</Button>
            </Link>
            <Button type="submit" loading={submitting}>
              {isEdit ? 'Save Changes' : 'Create Task'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}