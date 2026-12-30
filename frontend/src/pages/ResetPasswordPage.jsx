import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import BrandLogo from '../components/common/BrandLogo';
import { authService } from '../services/authService';
import { extractApiError } from '../utils/formatters';

const ResetPasswordPage = () => {
  const { token } = useParams();
  const [validating, setValidating] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const checkToken = async () => {
      setValidating(true);
      setTokenError('');
      try {
        await authService.validateResetToken(token);
        if (active) setTokenValid(true);
      } catch (err) {
        if (active) {
          setTokenValid(false);
          setTokenError(
            extractApiError(err, 'Password reset link is invalid or has expired.')
          );
        }
      } finally {
        if (active) setValidating(false);
      }
    };
    checkToken();
    return () => {
      active = false;
    };
  }, [token]);

  const validateForm = () => {
    const nextErrors = {};
    if (!password) {
      nextErrors.password = 'New password is required.';
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters long.';
    } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      nextErrors.password =
        'Password must include at least one letter and one number.';
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your new password.';
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    setError('');
    try {
      await authService.resetPassword({ token, password, confirmPassword });
      setDone(true);
    } catch (err) {
      setError(
        extractApiError(err, 'Password reset link is invalid or has expired.')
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
          <h1 className="text-2xl font-bold text-[#F9FAFB]">Set a new password</h1>
          <p className="mt-1.5 text-sm text-[#9CA3AF]">
            Choose a strong password to secure your JobTrack account
          </p>
        </div>

        <div className="card-surface p-6 sm:p-8">
          {validating ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#8B5CF6]" />
              <p className="text-sm text-[#9CA3AF]">Validating your reset link...</p>
            </div>
          ) : done ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#22C55E]" />
              <p className="text-sm font-medium text-[#F9FAFB]">
                Your password has been reset successfully.
              </p>
              <p className="text-xs text-[#9CA3AF]">
                This reset link has been invalidated. Sign in using your new password.
              </p>
              <Link to="/login" className="btn-primary w-full">
                Sign In Now
              </Link>
            </div>
          ) : !tokenValid ? (
            <div className="space-y-4 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-[#EF4444]" />
              <p className="text-sm font-medium text-[#FCA5A5]">{tokenError}</p>
              <p className="text-xs text-[#9CA3AF]">
                Reset links are single-use and expire after 15 minutes.
              </p>
              <Link to="/forgot-password" className="btn-primary w-full">
                Request a New Reset Link
              </Link>
              <Link
                to="/login"
                className="block text-xs text-[#9CA3AF] hover:text-[#F9FAFB]"
              >
                Back to login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/10 px-3.5 py-2.5 text-sm text-[#FCA5A5]"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="rp-pw"
                  className="mb-1.5 block text-sm font-medium text-[#F9FAFB]"
                >
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="rp-pw"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((p) => ({ ...p, password: '' }));
                      }
                    }}
                    placeholder="Min 8 chars with letter & number"
                    className={`input-field pr-10 ${
                      fieldErrors.password ? 'input-error' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-[#F87171]">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="rp-cpw"
                  className="mb-1.5 block text-sm font-medium text-[#F9FAFB]"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    id="rp-cpw"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrors.confirmPassword) {
                        setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
                      }
                    }}
                    placeholder="Re-enter your new password"
                    className={`input-field pr-10 ${
                      fieldErrors.confirmPassword ? 'input-error' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-[#F87171]">
                    {fieldErrors.confirmPassword}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
                {submitting ? 'Resetting password...' : 'Reset Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
