import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft } from 'lucide-react';
import { projectApi } from '../api/projectApi';
import { userApi } from '../api/userApi';
import { notify } from '../features/ui/uiSlice';
import { PROJECT_STATUSES, toDateInputValue } from '../utils/formatters';
import { Button, Card, Input, Select, Spinner, Textarea } from '../components/common/UI';

const projectSchema = z
  .object({
    name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(120),
    description: z.string().trim().max(2000).optional().default(''),
    status: z.enum(['Active', 'On Hold', 'Completed', 'Archived']).default('Active'),
    startDate: z.string().optional().default(''),
    dueDate: z.string().optional().default(''),
  })
  .refine(
    (data) => {
      if (data.startDate && data.dueDate) {
        return new Date(data.dueDate) >= new Date(data.startDate);
      }
      return true;
    },
    { message: 'Due date cannot be earlier than start date', path: ['dueDate'] }
  );

export default function ProjectFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [loadingInit, setLoadingInit] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [teamUsers, setTeamUsers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [apiError, setApiError] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: { name: '', description: '', status: 'Active', startDate: '', dueDate: '' },
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        if (!isEdit) {
          const usersRes = await userApi.list({ isActive: 'true', limit: 100 });
          setTeamUsers(usersRes.data.users || []);
        } else {
          const res = await projectApi.getById(id);
          const p = res.data.project;
          reset({
            name: p.name,
            description: p.description || '',
            status: p.status,
            startDate: toDateInputValue(p.startDate),
            dueDate: toDateInputValue(p.dueDate),
          });
        }
      } catch (err) {
        setApiError(err.message);
      } finally {
        setLoadingInit(false);
      }
    };
    loadData();
  }, [id, isEdit, reset]);

  const toggleMember = (userId) => {
    setSelectedMembers((prev) =>
      prev.includes(userId) ? prev.filter((m) => m !== userId) : [...prev, userId]
    );
  };

  const onSubmit = async (values) => {
    setSubmitting(true);
    setApiError(null);
    try {
      const payload = {
        name: values.name,
        description: values.description,
        status: values.status,
        startDate: values.startDate || null,
        dueDate: values.dueDate || null,
      };

      if (isEdit) {
        await projectApi.update(id, payload);
        dispatch(notify('Project updated successfully', 'success'));
        navigate(`/projects/${id}`);
      } else {
        const res = await projectApi.create({ ...payload, members: selectedMembers });
        dispatch(notify('Project created successfully', 'success'));
        navigate(`/projects/${res.data.project._id}`);
      }
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) return <Spinner label="Loading project..." />;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        to={isEdit ? `/projects/${id}` : '/projects'}
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Link>

      <Card className="p-6 sm:p-8">
        <h1 className="text-xl font-bold mb-6">
          {isEdit ? 'Edit Project' : 'Create New Project'}
        </h1>

        {apiError && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Input
            label="Project Name"
            placeholder="e.g., Mobile App v2 Launch"
            error={errors.name?.message}
            {...register('name')}
          />

          <Textarea
            label="Description"
            placeholder="Outline project scope, milestones, and deliverables..."
            rows={4}
            error={errors.description?.message}
            {...register('description')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select label="Status" error={errors.status?.message} {...register('status')}>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Input
              label="Start Date"
              type="date"
              error={errors.startDate?.message}
              {...register('startDate')}
            />
            <Input
              label="Due Date"
              type="date"
              error={errors.dueDate?.message}
              {...register('dueDate')}
            />
          </div>

          {!isEdit && teamUsers.length > 0 && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Initial Team Members (optional — you are added automatically)
              </label>
              <div className="max-h-44 overflow-y-auto rounded-lg border border-slate-200 p-2 space-y-1 dark:border-slate-700">
                {teamUsers.map((u) => (
                  <label
                    key={u._id}
                    className="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedMembers.includes(u._id)}
                      onChange={() => toggleMember(u._id)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="font-medium">{u.name}</span>
                    <span className="text-xs text-slate-500">({u.role})</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Link to={isEdit ? `/projects/${id}` : '/projects'}>
              <Button variant="secondary">Cancel</Button>
            </Link>
            <Button type="submit" loading={submitting}>
              {isEdit ? 'Save Changes' : 'Create Project'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}