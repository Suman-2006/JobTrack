import { ArrowRight, CalendarClock, ClipboardList, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CompanyLogo from '../../components/common/CompanyLogo';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { applicationService } from '../../services/applicationService';
import { extractApiError, formatDate, formatInterviewDate } from '../../utils/formatters';

const TABS = [
  { id: 'all', label: 'All Applications' },
  { id: 'active', label: 'Active' },
  { id: 'interview', label: 'Interview Scheduled' },
  { id: 'selected', label: 'Selected' },
  { id: 'rejected', label: 'Rejected' },
];

const MyApplicationsPage = () => {
  const [tab, setTab] = useState('all');
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await applicationService.getMyApplications({ tab });
      setApplications(response.data?.applications || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load applications.'));
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  return (
    <div className="space-y-5">
      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
              tab === item.id
                ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#F9FAFB]'
                : 'border-[#243044] bg-[#151D2E] text-[#9CA3AF] hover:text-[#F9FAFB]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your applications..." />
      ) : error ? (
        <div className="card-surface p-8 text-center">
          <p className="text-sm text-[#FCA5A5]">{error}</p>
          <button type="button" onClick={loadApplications} className="btn-secondary mt-4">
            Try Again
          </button>
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={tab === 'all' ? 'No applications yet' : 'No applications in this category'}
          description="Apply to open roles and monitor every recruiter update, interview, and final result right here."
          action={
            <Link to="/jobs" className="btn-primary">
              <Search className="h-4 w-4" />
              Find Jobs
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <div
              key={app._id}
              className="card-surface flex flex-col justify-between gap-4 p-5 transition-colors hover:border-[#8B5CF6]/40 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <CompanyLogo
                  name={app.company?.name}
                  logoUrl={app.company?.logo?.url}
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/my-applications/${app._id}`}
                      className="truncate text-base font-semibold text-[#F9FAFB] hover:text-[#A78BFA]"
                    >
                      {app.job?.title || 'Job Role'}
                    </Link>
                    <StatusBadge status={app.status} />
                    {app.verificationStatus && (
                      <StatusBadge
                        status={app.verificationStatus}
                        label={
                          app.verificationStatus === 'verified'
                            ? 'Verified'
                            : app.verificationStatus === 'rejected'
                            ? 'Verification Rejected'
                            : 'Awaiting Verification'
                        }
                      />
                    )}
                  </div>
                  <p className="text-sm text-[#9CA3AF]">
                    {app.company?.name} · Applied {formatDate(app.createdAt)} · Updated {formatDate(app.updatedAt)}
                  </p>
                  {app.recruiterFeedback && (
                    <p className="text-xs text-[#D1D5DB]">
                      <span className="font-medium text-[#A78BFA]">Feedback:</span>{' '}
                      {app.recruiterFeedback}
                    </p>
                  )}
                  {app.nextInterview && (
                    <p className="inline-flex items-center gap-1.5 rounded-md bg-[#8B5CF6]/15 px-2.5 py-1 text-xs font-medium text-[#C4B5FD]">
                      <CalendarClock className="h-3.5 w-3.5" />
                      {app.nextInterview.round}: {formatInterviewDate(app.nextInterview.scheduledAt)} ({app.nextInterview.mode})
                    </p>
                  )}
                </div>
              </div>

              <Link
                to={`/my-applications/${app._id}`}
                className="btn-secondary shrink-0 self-start text-xs sm:self-center"
              >
                Track Progress
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyApplicationsPage;
