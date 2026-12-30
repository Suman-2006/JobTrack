import {
  ArrowLeft,
  CalendarClock,
  Download,
  ExternalLink,
  FileText,
  MessageSquare,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ApplicationTimeline from '../../components/applications/ApplicationTimeline';
import CompanyLogo from '../../components/common/CompanyLogo';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { applicationService } from '../../services/applicationService';
import {
  extractApiError,
  formatDate,
  formatInterviewDate,
  getSafeExternalUrl,
} from '../../utils/formatters';
import {
  extractBlobApiError,
  triggerPdfDownload,
  verifyPdfBlob,
} from '../../utils/resumeHelper';

const WITHDRAWABLE = ['Applied', 'Under Review', 'Shortlisted', 'Interview Scheduled'];

const ApplicationTrackerPage = () => {
  const { id } = useParams();
  const toast = useToast();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  const loadApplication = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await applicationService.getById(id);
      setApplication(response.data?.application);
    } catch (err) {
      setError(extractApiError(err, 'Application not found.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadApplication();
  }, [loadApplication]);

  const handleDownloadResume = async (download = true) => {
    try {
      const rawBlob = await applicationService.fetchResumeBlob(id, download);
      const pdfBlob = await verifyPdfBlob(rawBlob);
      triggerPdfDownload(pdfBlob, application?.resume?.fileName || 'resume.pdf');
    } catch (err) {
      const msg = await extractBlobApiError(
        err,
        'Could not download resume PDF.'
      );
      toast.error(msg);
    }
  };

  const handleWithdraw = async () => {
    setWithdrawing(true);
    try {
      await applicationService.withdraw(id);
      toast.success('Application withdrawn.');
      setShowWithdraw(false);
      loadApplication();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not withdraw application.'));
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading application tracker..." />;

  if (error || !application) {
    return (
      <div className="card-surface mx-auto max-w-lg p-8 text-center">
        <p className="text-sm text-[#FCA5A5]">{error || 'Application not found.'}</p>
        <Link to="/my-applications" className="btn-secondary mt-4">
          Back to My Applications
        </Link>
      </div>
    );
  }

  const company = application.company || {};
  const job = application.job || {};
  const canWithdraw = WITHDRAWABLE.includes(application.status);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/my-applications"
          className="inline-flex items-center gap-1.5 text-sm text-[#9CA3AF] hover:text-[#F9FAFB]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Applications
        </Link>

        {canWithdraw && (
          <button
            type="button"
            onClick={() => setShowWithdraw(true)}
            className="btn-secondary border-[#EF4444]/30 text-xs text-[#F87171] hover:bg-[#EF4444]/10"
          >
            <XCircle className="h-4 w-4" />
            Withdraw Application
          </button>
        )}
      </div>

      {/* Header */}
      <div className="card-surface flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <CompanyLogo size="lg" name={company.name} logoUrl={company.logo?.url} />
          <div>
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <StatusBadge status={application.status} />
              {application.verificationStatus && (
                <StatusBadge
                  status={application.verificationStatus}
                  label={
                    application.verificationStatus === 'verified'
                      ? 'Verified by Admin'
                      : application.verificationStatus === 'rejected'
                      ? 'Verification Rejected'
                      : 'Awaiting Admin Verification'
                  }
                />
              )}
              <span className="text-xs text-[#9CA3AF]">
                Applied {formatDate(application.createdAt)}
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#F9FAFB] sm:text-2xl">
              {job.title || 'Job Role'}
            </h2>
            <p className="text-sm font-medium text-[#A78BFA]">{company.name}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {job._id && (
            <Link to={`/jobs/${job._id}`} className="btn-secondary text-xs">
              View Job
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => handleDownloadResume(true)}
            className="btn-secondary text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            My Resume
          </button>
        </div>
      </div>

      {/* Live Timeline */}
      <div className="card-surface p-6">
        <h3 className="mb-5 text-base font-semibold text-[#F9FAFB]">
          Application Progress
        </h3>
        <ApplicationTimeline
          currentStatus={application.status}
          statusHistory={application.statusHistory || []}
        />
      </div>

      {/* Recruiter Feedback */}
      {application.recruiterFeedback && (
        <div className="card-surface p-6">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#F9FAFB]">
            <MessageSquare className="h-4 w-4 text-[#8B5CF6]" />
            Recruiter Feedback
          </h3>
          <p className="whitespace-pre-line text-sm text-[#D1D5DB]">
            {application.recruiterFeedback}
          </p>
        </div>
      )}

      {/* Interviews */}
      {application.interviews?.length > 0 && (
        <div className="card-surface p-6 space-y-3">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#F9FAFB]">
            <CalendarClock className="h-4.5 w-4.5 text-[#8B5CF6]" />
            Scheduled Interviews
          </h3>
          {application.interviews.map((item) => {
            const meetingUrl =
              item.mode === 'Online' ? getSafeExternalUrl(item.locationOrLink) : '';
            return (
              <div
                key={item._id}
                className="rounded-lg border border-[#243044] bg-[#0B0F19]/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#F9FAFB]">{item.round}</p>
                  <StatusBadge status={item.status} />
                </div>
                <p className="mt-1 text-xs text-[#9CA3AF]">
                  {formatInterviewDate(item.scheduledAt)} · {item.durationMinutes} min · {item.mode}
                </p>
                <p className="mt-2 text-xs text-[#D1D5DB]">
                  {item.mode === 'Online' ? 'Meeting Link: ' : 'Location: '}
                  {meetingUrl ? (
                    <a
                      href={meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#A78BFA] underline"
                    >
                      {item.locationOrLink}
                    </a>
                  ) : (
                    item.locationOrLink
                  )}
                </p>
                {item.instructions && (
                  <p className="mt-2 text-xs text-[#9CA3AF]">
                    <strong className="text-[#D1D5DB]">Instructions:</strong> {item.instructions}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Cover Letter */}
      {application.coverLetter && (
        <div className="card-surface p-6">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#F9FAFB]">
            <FileText className="h-4 w-4 text-[#3B82F6]" />
            Submitted Cover Letter
          </h3>
          <p className="whitespace-pre-line text-sm text-[#D1D5DB]">
            {application.coverLetter}
          </p>
        </div>
      )}

      <ConfirmDialog
        isOpen={showWithdraw}
        title="Withdraw this application?"
        message="The recruiter will be notified and your application will be marked as Withdrawn."
        confirmText="Withdraw"
        loading={withdrawing}
        onConfirm={handleWithdraw}
        onCancel={() => !withdrawing && setShowWithdraw(false)}
      />
    </div>
  );
};

export default ApplicationTrackerPage;
