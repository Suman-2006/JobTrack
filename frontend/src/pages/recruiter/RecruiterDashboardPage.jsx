import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CalendarClock,
  Plus,
  Star,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import ActivityChart from '../../components/dashboard/ActivityChart';
import StatCard from '../../components/dashboard/StatCard';
import StatusChart from '../../components/dashboard/StatusChart';
import { portalService } from '../../services/portalService';
import { extractApiError, formatDate, formatInterviewDate } from '../../utils/formatters';

const RecruiterDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await portalService.getRecruiterDashboard();
      setData(response.data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load recruiter dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingSpinner label="Loading recruiter dashboard..." />;
  if (error) {
    return (
      <div className="card-surface p-8 text-center">
        <p className="text-sm text-[#FCA5A5]">{error}</p>
        <button type="button" onClick={load} className="btn-secondary mt-4">Try Again</button>
      </div>
    );
  }

  const company = data?.company;
  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      {!company && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-[#F9FAFB]">Set up your company profile first</p>
            <p className="text-xs text-[#C4B5FD]">
              Create your company profile so admins can verify it and you can publish job vacancies.
            </p>
          </div>
          <Link to="/recruiter/company" className="btn-primary text-xs whitespace-nowrap">
            <Building2 className="h-4 w-4" /> Create Company Profile
          </Link>
        </div>
      )}

      {company && company.approvalStatus !== 'approved' && (
        <div className="flex flex-col items-start justify-between gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-[#FDE68A]">
            <strong>{company.name}</strong> status:{' '}
            <span className="capitalize font-semibold">{company.approvalStatus}</span>. Jobs appear publicly once both your company and job are approved by an admin.
          </p>
          <StatusBadge status={company.approvalStatus} />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#F9FAFB]">
            {company ? company.name : 'Recruiter Overview'}
          </h2>
          <p className="text-sm text-[#9CA3AF]">Live hiring funnel and vacancy performance</p>
        </div>
        <Link to="/recruiter/jobs/new" className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Post New Job
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard title="Jobs Posted" value={s.totalJobs || 0} subtitle={`${s.activeJobs || 0} active · ${s.closedJobs || 0} closed`} icon={Briefcase} accent="violet" />
        <StatCard title="Verified Applicants" value={s.totalApplicants || 0} subtitle={s.pendingVerification ? `${s.pendingVerification} awaiting admin verification` : 'Admin-verified only'} icon={Users} accent="blue" />
        <StatCard title="Shortlisted" value={s.shortlisted || 0} icon={Star} accent="amber" />
        <StatCard title="Interviews" value={s.interviewsScheduled || 0} icon={CalendarClock} accent="violet" />
        <StatCard title="Selected" value={s.selected || 0} subtitle={`${s.rejected || 0} rejected`} icon={Award} accent="green" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <StatusChart data={data?.statusDistribution || []} />
        <ActivityChart data={data?.monthlyActivity || []} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="card-surface p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#F9FAFB]">Recent Applicants</h3>
            <Link to="/recruiter/applicants" className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA] hover:text-[#C4B5FD]">
              Manage all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {!data?.recentApplications?.length ? (
            <p className="py-8 text-center text-xs text-[#9CA3AF]">No applicants received yet.</p>
          ) : (
            <div className="divide-y divide-[#243044]/70">
              {data.recentApplications.map((app) => (
                <div key={app._id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="text-sm font-semibold text-[#F9FAFB]">{app.applicantName}</p>
                    <p className="text-xs text-[#9CA3AF]">
                      {app.job?.title} · {formatDate(app.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-[#F9FAFB]">Upcoming Interviews</h3>
            <Link to="/recruiter/interviews" className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA]">
              Calendar <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {!data?.upcomingInterviews?.length ? (
            <p className="py-8 text-center text-xs text-[#9CA3AF]">No interviews scheduled.</p>
          ) : (
            <ul className="space-y-2.5">
              {data.upcomingInterviews.map((item) => (
                <li key={item._id} className="rounded-lg border border-[#243044] bg-[#0B0F19]/60 p-3">
                  <p className="text-sm font-semibold text-[#F9FAFB]">{item.applicantId?.name}</p>
                  <p className="text-xs text-[#A78BFA]">{item.jobId?.title} · {item.round}</p>
                  <p className="mt-1 text-xs text-[#9CA3AF]">{formatInterviewDate(item.scheduledAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default RecruiterDashboardPage;
