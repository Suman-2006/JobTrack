import { ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/common/BrandLogo';
import { authService } from '../services/authService';
import { extractApiError } from '../utils/formatters';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid registered email address.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const response = await authService.forgotPassword(trimmed);
      setSubmittedMsg(response.message);
    } catch (err) {
      setError(
        extractApiError(
          err,
          'Unable to send the password reset email right now. Please try again later.'
        )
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
          <h1 className="text-2xl font-bold text-[#F9FAFB]">Forgot password</h1>
          <p className="mt-1.5 text-sm text-[#9CA3AF]">
            Enter your Job Seeker, Recruiter, or Admin email to receive a reset link
          </p>
        </div>

        <div className="card-surface p-6 sm:p-8">
          {submittedMsg ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#22C55E]" />
              <p className="text-sm text-[#F9FAFB]">{submittedMsg}</p>
              <p className="text-xs text-[#9CA3AF]">
                Check your inbox (and spam folder). The single-use reset link expires in 15 minutes.
              </p>
              <Link to="/login" className="btn-primary w-full">
                Back to Login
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
                  htmlFor="fp-email"
                  className="mb-1.5 block text-sm font-medium text-[#F9FAFB]"
                >
                  Registered Email Address
                </label>
                <input
                  id="fp-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="you@example.com"
                  className="input-field"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                {submitting ? 'Sending Reset Email...' : 'Send Reset Link'}
              </button>
              <Link
                to="/login"
                className="flex items-center justify-center gap-1.5 pt-2 text-xs text-[#9CA3AF] hover:text-[#F9FAFB]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to login
              </Link>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
