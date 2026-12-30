import { Briefcase, Eye, EyeOff, Loader2, User, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getRoleHomePath } from '../utils/constants';
import { extractApiError } from '../utils/formatters';

const RegisterPage = () => {
  const { register, isAuthenticated, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'jobseeker',
  });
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
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Full name must be at least 2 characters';
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address';
    }
    if (!form.password || form.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters long';
    } else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      nextErrors.password = 'Password must include at least one letter and one number';
    }
    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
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
      const response = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        role: form.role,
      });
      toast.success(
        form.role === 'recruiter'
          ? 'Recruiter account created! Set up your company profile next.'
          : 'Account created! Welcome to JobTrack.'
      );
      navigate(getRoleHomePath(response.data?.user?.role || form.role), {
        replace: true,
      });
    } catch (error) {
      setApiError(
        extractApiError(error, 'Unable to create account. Please try again.')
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
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-[#9CA3AF]">
            Choose how you want to use JobTrack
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

          {/* Account Type Picker */}
          <div>
            <span className="mb-2 block text-sm font-medium text-[#F9FAFB]">
              Account Type
            </span>
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  value: 'jobseeker',
                  title: 'Job Seeker',
                  desc: 'Find jobs & apply',
                  icon: User,
                },
                {
                  value: 'recruiter',
                  title: 'Recruiter',
                  desc: 'Post jobs & hire',
                  icon: Briefcase,
                },
              ].map(({ value, title, desc, icon: Icon }) => {
                const selected = form.role === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, role: value }))}
                    className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#F9FAFB]'
                        : 'border-[#243044] bg-[#0B0F19] text-[#9CA3AF] hover:border-[#334155]'
                    }`}
                  >
                    <Icon
                      className={`mb-1.5 h-4.5 w-4.5 ${
                        selected ? 'text-[#A78BFA]' : 'text-[#6B7280]'
                      }`}
                    />
                    <span className="text-sm font-semibold">{title}</span>
                    <span className="text-[11px] text-[#9CA3AF]">{desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-[#F9FAFB]">
              Full Name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Jane Doe"
              className={`input-field ${errors.name ? 'input-error' : ''}`}
            />
            {errors.name && <p className="mt-1 text-xs text-[#F87171]">{errors.name}</p>}
          </div>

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
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-[#F9FAFB]">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Min 8 chars, letter & number"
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

          <div>
            <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium text-[#F9FAFB]">
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Re-enter your password"
              className={`input-field ${errors.confirmPassword ? 'input-error' : ''}`}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-[#F87171]">{errors.confirmPassword}</p>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-2.5">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#9CA3AF]">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#A78BFA] hover:text-[#C4B5FD]">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
