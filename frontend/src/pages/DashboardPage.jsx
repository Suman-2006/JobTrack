import {
  ArrowRight,
  Award,
  Bookmark,
  Briefcase,
  CalendarClock,
  Layers,
  Search,
  Send,
  Star,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CompanyLogo from '../components/common/CompanyLogo';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatusBadge from '../components/common/StatusBadge';
import ActivityChart from '../components/dashboard/ActivityChart';
import StatCard from '../components/dashboard/StatCard';
import StatusChart from '../components/dashboard/StatusChart';
import { useAuth } from '../context/AuthContext';
import { applicationService } from '../services/applicationService';
import { extractApiError, formatDate, formatInterviewDate } from '../utils/formatters';

const DashboardPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await applicationService.getDashboardStats();
      setStats(response.data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load dashboard analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  if (error) {
    return (
      <div className="card-surface p-8 text-center">
        <p className="text-sm text-[#FCA5A5]">{error}</p>
        <button type="button" onClick={loadDashboard} className="btn-secondary mt-4">
          Try Again
        </button>
      </div>
    );
  }

  const summary = stats?.summary || {
    total: 0,
    applied: 0,
    shortlisted: 0,
    interviews: 0,
    selected: 0,
    rejected: 0,
  };
  const recentApplications = stats?.recentApplications || [];
  const upcomingInterviews = stats?.upcomingInterviews || [];
  const hasResume = Boolean(user?.resumes && user.resumes.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-[#F9FAFB] sm:text-2xl">
            Welcome back, {user?.name?.split(' ')[0] || 'there'}
          </h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            {summary.total === 0
              ? 'Complete your profile, upload a resume, and apply to open roles.'
              : `You are tracking ${summary.total} job application${summary.total === 1 ? '' : 's'}.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/saved-jobs" className="btn-secondary text-xs">
            <Bookmark className="h-4 w-4" />
            Saved Jobs
          </Link>
          <Link to="/jobs" className="btn-primary text-xs">
            <Search className="h-4 w-4" />
            Browse Jobs
          </Link>
        </div>
      </div>

      {!hasResume && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#FDE68A]">
              Upload your PDF resume to start applying
            </p>
            <p className="text-xs text-[#FCD34D]/80">
              Recruiters review your submitted resume directly through secure links.
            </p>
          </div>
          <Link to="/profile" className="btn-secondary text-xs whitespace-nowrap">
            Upload Resume →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard title="Total Applied" value={summary.total} icon={Layers} accent="violet" />
        <StatCard title="Active / Applied" value={summary.applied} icon={Send} accent="blue" />
        <StatCard title="Shortlisted" value={summary.shortlisted} icon={Star} accent="amber" />
        <StatCard title="Interviews" value={summary.interviews} icon={CalendarClock} accent="violet" />
        <StatCard title="Offers / Selected" value={summary.selected} subtitle={`${summary.rejected} rejected`} icon={Award} accent="green" />
      </div>

      {summary.total === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No applications submitted yet"
          description="Explore approved job vacancies posted by recruiters and submit your first application."
          action={
            <Link to="/jobs" className="btn-primary">
              <Search className="h-4 w-4" />
              Find Jobs
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <StatusChart data={stats?.statusDistribution || []} />
            <ActivityChart data={stats?.monthlyActivity || []} />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="card-surface p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#F9FAFB]">Recent Applications</h3>
                <Link to="/my-applications" className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA] hover:text-[#C4B5FD]">
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-[#243044]/70">
                {recentApplications.map((app) => (
                  <Link
                    key={app._id}
                    to={`/my-applications/${app._id}`}
                    className="flex flex-col justify-between gap-2 py-3 transition-colors hover:bg-[#1A2438]/50 sm:flex-row sm:items-center sm:rounded-lg sm:px-2"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <CompanyLogo size="sm" name={app.company?.name} logoUrl={app.company?.logo?.url} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F9FAFB]">
                          {app.job?.title || 'Job'}
                        </p>
                        <p className="truncate text-xs text-[#9CA3AF]">
                          {app.company?.name} · Applied {formatDate(app.createdAt)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={app.status} />
                  </Link>
                ))}
              </div>
            </div>

            <div className="card-surface p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#F9FAFB]">Upcoming Interviews</h3>
                <Link to="/interviews" className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA] hover:text-[#C4B5FD]">
                  Calendar <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {upcomingInterviews.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#9CA3AF]">
                  No upcoming interviews scheduled yet.
                </p>
              ) : (
                <ul className="space-y-3">
                  {upcomingInterviews.map((item) => (
                    <li
                      key={item._id}
                      className="rounded-lg border border-[#243044] bg-[#0B0F19]/60 p-3"
                    >
                      <p className="text-sm font-semibold text-[#F9FAFB] truncate">
                        {item.jobId?.title}
                      </p>
                      <p className="text-xs text-[#A78BFA]">{item.companyId?.name}</p>
                      <p className="mt-1.5 text-xs text-[#9CA3AF]">
                        {formatInterviewDate(item.scheduledAt)} · {item.mode}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardPage;
