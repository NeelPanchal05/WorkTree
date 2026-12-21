import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Layers } from 'lucide-react';
import { loginUser, setAuthUser } from '../features/auth/authSlice';
import { notify } from '../features/ui/uiSlice';
import { Alert, Button, Card, Input } from '../components/common/UI';
import GoogleLoginButton from '../components/auth/GoogleLoginButton';
import FacebookLoginButton from '../components/auth/FacebookLoginButton';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading } = useSelector((state) => state.auth);
  const [formError, setFormError] = useState(null);

  const from = location.state?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    setFormError(null);
    const result = await dispatch(loginUser(values));
    if (loginUser.fulfilled.match(result)) {
      dispatch(notify('Welcome back!', 'success'));
      navigate(from, { replace: true });
    } else {
      setFormError(result.payload || 'Login failed');
    }
  };

  const handleOAuthSuccess = (user) => {
    dispatch(setAuthUser(user));
    dispatch(notify(`Signed in as ${user.name}`, 'success'));
    navigate(from, { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bento-dot-bg px-4 py-12">
      <Card className="w-full max-w-md p-6 sm:p-8 shadow-xl">
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/25">
            <Layers className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Sign in to WorkTree</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage projects, tasks, and team workflows
          </p>
        </div>

        <Alert message={formError} className="mb-4" />

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            placeholder="you@company.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />
          <Button type="submit" loading={loading} className="w-full py-2.5">
            Sign In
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
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            Create one
          </Link>
        </p>
      </Card>
    </div>
  );
}