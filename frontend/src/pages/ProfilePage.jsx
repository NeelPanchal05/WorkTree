import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Trash2, AlertTriangle } from 'lucide-react';
import { deleteAccount, updateProfile } from '../features/auth/authSlice';
import { notify } from '../features/ui/uiSlice';
import { ROLE_BADGE_MAP } from '../utils/formatters';
import { Alert, Badge, Button, Card, Input, Modal } from '../components/common/UI';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  avatar: z.string().trim().url('Enter a valid URL').or(z.literal('')).optional(),
  currentPassword: z.string().optional(),
  newPassword: z
    .string()
    .min(6, 'New password must be at least 6 characters')
    .or(z.literal(''))
    .optional(),
});

export default function ProfilePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading } = useSelector((state) => state.auth);
  const [apiError, setApiError] = useState(null);

  // Delete Account modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      avatar: user?.avatar || '',
      currentPassword: '',
      newPassword: '',
    },
  });

  const onSubmit = async (values) => {
    setApiError(null);
    const payload = { name: values.name, avatar: values.avatar || '' };
    if (values.newPassword) {
      payload.newPassword = values.newPassword;
      if (values.currentPassword) payload.currentPassword = values.currentPassword;
    }

    const result = await dispatch(updateProfile(payload));
    if (updateProfile.fulfilled.match(result)) {
      dispatch(notify('Profile updated successfully', 'success'));
      resetField('currentPassword');
      resetField('newPassword');
    } else {
      setApiError(result.payload || 'Could not update profile');
    }
  };

  const openDeleteModal = () => {
    setDeletePassword('');
    setDeleteError(null);
    setDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setDeleteModalOpen(false);
    setDeletePassword('');
    setDeleteError(null);
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!deletePassword) {
      setDeleteError('Please enter your current password to confirm.');
      return;
    }

    setDeleting(true);
    setDeleteError(null);
    const result = await dispatch(deleteAccount(deletePassword));

    if (deleteAccount.fulfilled.match(result)) {
      dispatch(notify('Your account has been permanently deleted.', 'info'));
      navigate('/login', { replace: true });
    } else {
      setDeleteError(result.payload || 'Failed to delete account');
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profile Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your personal details, password, and account access
        </p>
      </div>

      <Card className="p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-white/10">
          <div>
            <p className="font-semibold text-base">{user?.name}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
          </div>
          <Badge color={ROLE_BADGE_MAP[user?.role]}>{user?.role}</Badge>
        </div>

        <Alert message={apiError} />

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Full Name"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Avatar URL (optional)"
            placeholder="https://example.com/avatar.png"
            error={errors.avatar?.message}
            {...register('avatar')}
          />

          <div className="border-t border-slate-200 pt-4 dark:border-white/10 space-y-4">
            <h2 className="text-sm font-semibold">Change Password (Optional)</h2>
            <Input
              label="Current Password"
              type="password"
              placeholder="Required if changing an existing password"
              error={errors.currentPassword?.message}
              {...register('currentPassword')}
            />
            <Input
              label="New Password"
              type="password"
              placeholder="Minimum 6 characters"
              error={errors.newPassword?.message}
              {...register('newPassword')}
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" loading={loading}>
              Save Profile
            </Button>
          </div>
        </form>
      </Card>

      {/* Danger Zone */}
      <Card className="p-6 ring-rose-500/25 dark:ring-rose-500/30">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-semibold text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4" />
              Danger Zone
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
              Permanently delete your account, any projects you own, and revoke all
              sessions. This action cannot be undone.
            </p>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={openDeleteModal}
            className="shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            Delete Account
          </Button>
        </div>
      </Card>

      {/* Password Confirmation Modal */}
      <Modal
        open={deleteModalOpen}
        onClose={closeDeleteModal}
        title="Delete Your Account"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            This will permanently delete your account (<strong>{user?.email}</strong>)
            and any projects you own. Enter your current password to confirm.
          </p>

          <Alert message={deleteError} />

          <Input
            label="Current Password"
            type="password"
            autoFocus
            placeholder="Enter your current password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            disabled={deleting}
          />

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              variant="secondary"
              onClick={closeDeleteModal}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              loading={deleting}
              disabled={!deletePassword}
            >
              Permanently Delete
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}