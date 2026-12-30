import { Eye, EyeOff, Loader2, LogIn } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getRoleHomePath } from '../utils/constants';
import { extractApiError } from '../utils/formatters';

const LoginPage = () => {
  const { login, isAuthenticated, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={getRoleHomePath(user?.role)} replace />;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (apiError) setApiError('');
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.email.trim()) {
      nextErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address';
    }
    if (!form.password) {
      nextErrors.password = 'Password is required';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setApiError('');
    try {
      const response = await login({
        email: form.email.trim(),
        password: form.password,
      });
      const loggedInRole = response.data?.user?.role;
      toast.success('Welcome back to JobTrack!');
      navigate(getRoleHomePath(loggedInRole), { replace: true });
    } catch (error) {
      setApiError(
        extractApiError(error, 'Invalid email or password. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0F19] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link to="/" className="mb-5">
            <BrandLogo />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-[#F9FAFB]">
            Sign in to JobTrack
          </h1>
          <p className="mt-1.5 text-sm text-[#9CA3AF]">
            Access your Job Seeker, Recruiter, or Admin workspace
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="card-surface space-y-4 p-6 sm:p-8"
          noValidate
        >
          {apiError && (
            <div
              role="alert"
              className="rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/10 px-3.5 py-2.5 text-sm text-[#FCA5A5]"
            >
              {apiError}
            </div>
          )}

          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-[#F9FAFB]">
              Email Address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              className={`input-field ${errors.email ? 'input-error' : ''}`}
            />
            {errors.email && <p className="mt-1 text-xs text-[#F87171]">{errors.email}</p>}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="block text-sm font-medium text-[#F9FAFB]">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#A78BFA] hover:text-[#C4B5FD]"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                className={`input-field pr-10 ${errors.password ? 'input-error' : ''}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs text-[#F87171]">{errors.password}</p>}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-2.5">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>

          <p className="pt-1 text-center text-xs text-[#9CA3AF]">
            Password reset works for Job Seeker, Recruiter, and Admin accounts.
          </p>
        </form>

        <p className="mt-6 text-center text-sm text-[#9CA3AF]">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-medium text-[#A78BFA] hover:text-[#C4B5FD]">
            Create one now
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
