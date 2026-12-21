import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Layers } from 'lucide-react';
import { registerUser, setAuthUser } from '../features/auth/authSlice';
import { notify } from '../features/ui/uiSlice';
import { Alert, Button, Card, Input, Select } from '../components/common/UI';
import GoogleLoginButton from '../components/auth/GoogleLoginButton';
import FacebookLoginButton from '../components/auth/FacebookLoginButton';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please enter a valid email address'),
    role: z.enum(['Admin', 'Manager', 'Member']).default('Member'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((state) => state.auth);
  const [formError, setFormError] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'Member',
    },
  });

  const onSubmit = async ({ name, email, password, role }) => {
    setFormError(null);
    const result = await dispatch(registerUser({ name, email, password, role }));
    if (registerUser.fulfilled.match(result)) {
      dispatch(notify(`Account created as ${role}!`, 'success'));
      navigate('/dashboard', { replace: true });
    } else {
      setFormError(result.payload || 'Registration failed');
    }
  };

  const handleOAuthSuccess = (user) => {
    dispatch(setAuthUser(user));
    dispatch(notify(`Welcome, ${user.name}!`, 'success'));
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bento-dot-bg px-4 py-12">
      <Card className="w-full max-w-md p-6 sm:p-8 shadow-xl">
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/25">
            <Layers className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Create your account</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Start collaborating with your team on WorkTree
          </p>
        </div>

        <Alert message={formError} className="mb-4" />

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Full name"
            placeholder="Alex Rivera"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Email address"
            type="email"
            placeholder="you@company.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Select
            label="Account Role"
            error={errors.role?.message}
            {...register('role')}
          >
            <option value="Member">Member — View assigned projects &amp; tasks</option>
            <option value="Manager">Manager — Create projects &amp; manage teams</option>
            <option value="Admin">Admin — Full workspace &amp; user management</option>
          </Select>
          <Input
            label="Password"
            type="password"
            placeholder="Minimum 6 characters"
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            label="Confirm password"
            type="password"
            placeholder="Re-enter password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
          <Button type="submit" loading={loading} className="w-full py-2.5">
            Create Account
          </Button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200 dark:border-white/10" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-3 text-slate-400 dark:bg-[#111827]">
              Or continue with
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <GoogleLoginButton
            onSuccess={handleOAuthSuccess}
            onError={(msg) => setFormError(msg)}
          />
          <FacebookLoginButton
            onSuccess={handleOAuthSuccess}
            onError={(msg) => setFormError(msg)}
          />
        </div>

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}