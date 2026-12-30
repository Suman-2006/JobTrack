import {
  CalendarPlus,
  Download,
  ExternalLink,
  Loader2,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { applicationService } from '../../services/applicationService';
import { portalService } from '../../services/portalService';
import { APPLICATION_STATUSES } from '../../utils/constants';
import { extractApiError, formatDate, getSafeExternalUrl } from '../../utils/formatters';
import {
  extractBlobApiError,
  triggerPdfDownload,
  verifyPdfBlob,
} from '../../utils/resumeHelper';

const RecruiterApplicantsPage = () => {
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [jobId, setJobId] = useState(searchParams.get('jobId') || '');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const [selected, setSelected] = useState(null);
  const [statusForm, setStatusForm] = useState({ status: '', recruiterFeedback: '', recruiterNotes: '' });
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [scheduleTarget, setScheduleTarget] = useState(null);
  const [interviewForm, setInterviewForm] = useState({
    scheduledAt: '',
    durationMinutes: 45,
    mode: 'Online',
    locationOrLink: '',
    round: 'Technical Interview',
    instructions: '',
    message: '',
  });
  const [scheduling, setScheduling] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        portalService.getRecruiterJobs(),
        portalService.getRecruiterApplicants({
          jobId: jobId || undefined,
          status: status || undefined,
          search: debouncedSearch || undefined,
        }),
      ]);
      setJobs(jobsRes.data?.jobs || []);
      setApplications(appsRes.data?.applications || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load applicants.'));
    } finally {
      setLoading(false);
    }
  }, [jobId, status, debouncedSearch, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openApplicant = (app) => {
    setSelected(app);
    setStatusForm({
      status: app.status,
      recruiterFeedback: app.recruiterFeedback || '',
      recruiterNotes: app.recruiterNotes || '',
    });
  };

  const handleDownloadResume = async (appId, download = true, fileName = 'resume.pdf') => {
    try {
      const rawBlob = await applicationService.fetchResumeBlob(appId, download);
      const pdfBlob = await verifyPdfBlob(rawBlob);
      triggerPdfDownload(pdfBlob, fileName);
    } catch (err) {
      const msg = await extractBlobApiError(err, 'Could not access resume PDF.');
      toast.error(msg);
    }
  };

  const handleStatusSave = async (e) => {
    e.preventDefault();
    setUpdatingStatus(true);
    try {
      await portalService.updateApplicationStatus(selected._id, statusForm);
      toast.success(`Applicant moved to ${statusForm.status}.`);
      setSelected(null);
      loadData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update status.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    setScheduling(true);
    try {
      await portalService.scheduleInterview({
        applicationId: scheduleTarget._id,
        ...interviewForm,
        scheduledAt: new Date(interviewForm.scheduledAt).toISOString(),
      });
      toast.success('Interview scheduled & applicant notified!');
      setScheduleTarget(null);
      setInterviewForm({
        scheduledAt: '',
        durationMinutes: 45,
        mode: 'Online',
        locationOrLink: '',
        round: 'Technical Interview',
        instructions: '',
        message: '',
      });
      loadData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to schedule interview.'));
    } finally {
      setScheduling(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-4 py-3 text-xs text-[#BFDBFE]">
        Only <strong>admin-verified</strong> applications are displayed here with full candidate details, resumes, and interview scheduling.
      </div>

      <div className="card-surface grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidate name or email..."
            className="input-field pl-10"
          />
        </div>
        <select value={jobId} onChange={(e) => setJobId(e.target.value)} className="input-field">
          <option value="">All Jobs</option>
          {jobs.map((j) => (
            <option key={j._id} value={j._id}>{j.title}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field">
          <option value="">All Statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading applicants..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No applicants found"
          description="Applications submitted to your job postings will appear here."
        />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#243044] bg-[#111827]/70 text-xs uppercase text-[#9CA3AF]">
              <tr>
                <th className="px-5 py-3.5">Applicant</th>
                <th className="px-5 py-3.5">Job</th>
                <th className="px-5 py-3.5">Applied</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Resume</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#243044]/60">
              {applications.map((app) => (
                <tr key={app._id} className="hover:bg-[#1A2438]/60">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[#F9FAFB]">{app.applicantName}</p>
                    <p className="text-xs text-[#9CA3AF]">{app.applicantEmail}</p>
                  </td>
                  <td className="px-5 py-4 text-xs text-[#D1D5DB]">{app.job?.title}</td>
                  <td className="px-5 py-4 text-xs text-[#9CA3AF]">{formatDate(app.createdAt)}</td>
                  <td className="px-5 py-4"><StatusBadge status={app.status} /></td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadResume(app._id, true, app.resume?.fileName)
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA] hover:underline cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" /> PDF
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openApplicant(app)}
                        className="btn-secondary px-2.5 py-1.5 text-xs"
                      >
                        <UserCheck className="h-3.5 w-3.5" /> Review
                      </button>
                      <button
                        type="button"
                        onClick={() => setScheduleTarget(app)}
                        className="btn-primary px-2.5 py-1.5 text-xs"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" /> Interview
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Applicant Review Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#243044] bg-[#151D2E] p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-[#243044] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#F9FAFB]">{selected.applicantName}</h3>
                <p className="text-xs text-[#9CA3AF]">
                  {selected.applicantEmail} · {selected.applicantPhone || 'No phone'} · Applying for <strong className="text-[#A78BFA]">{selected.job?.title}</strong>
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"><X className="h-5 w-5" /></button>
            </div>

            {selected.applicant && (
              <div className="space-y-3 text-xs">
                {selected.applicant.headline && <p className="text-sm font-medium text-[#D1D5DB]">{selected.applicant.headline}</p>}
                <div className="flex flex-wrap gap-3">
                  {getSafeExternalUrl(selected.applicant.linkedinUrl) && (
                    <a href={getSafeExternalUrl(selected.applicant.linkedinUrl)} target="_blank" rel="noopener noreferrer" className="text-[#60A5FA] hover:underline inline-flex items-center gap-1">LinkedIn <ExternalLink className="h-3 w-3" /></a>
                  )}
                  {getSafeExternalUrl(selected.applicant.githubUrl) && (
                    <a href={getSafeExternalUrl(selected.applicant.githubUrl)} target="_blank" rel="noopener noreferrer" className="text-[#A78BFA] hover:underline inline-flex items-center gap-1">GitHub <ExternalLink className="h-3 w-3" /></a>
                  )}
                  <button type="button" onClick={() => handleDownloadResume(selected._id, true, selected.resume?.fileName)} className="text-[#4ADE80] hover:underline inline-flex items-center gap-1 cursor-pointer">
                    <Download className="h-3 w-3" /> Download Resume ({selected.resume?.fileName})
                  </button>
                </div>
                {selected.applicant.skills?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selected.applicant.skills.map((skill) => (
                      <span key={skill} className="rounded bg-[#0B0F19] px-2 py-0.5 text-[#D1D5DB]">{skill}</span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {selected.coverLetter && (
              <div className="rounded-lg border border-[#243044] bg-[#0B0F19]/60 p-3">
                <p className="mb-1 text-[11px] font-semibold uppercase text-[#9CA3AF]">Cover Letter</p>
                <p className="whitespace-pre-line text-xs text-[#D1D5DB]">{selected.coverLetter}</p>
              </div>
            )}

            <form onSubmit={handleStatusSave} className="space-y-3 border-t border-[#243044] pt-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Update Application Status</label>
                <select value={statusForm.status} onChange={(e) => setStatusForm((p) => ({ ...p, status: e.target.value }))} className="input-field">
                  {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Feedback (visible to applicant)</label>
                <textarea rows={2} value={statusForm.recruiterFeedback} onChange={(e) => setStatusForm((p) => ({ ...p, recruiterFeedback: e.target.value }))} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Private Recruiter Notes (hidden from applicant)</label>
                <textarea rows={2} value={statusForm.recruiterNotes} onChange={(e) => setStatusForm((p) => ({ ...p, recruiterNotes: e.target.value }))} className="input-field" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setSelected(null)} className="btn-secondary">Close</button>
                <button type="submit" disabled={updatingStatus} className="btn-primary">
                  {updatingStatus && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {scheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#243044] bg-[#151D2E] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#F9FAFB]">Schedule Interview</h3>
                <p className="text-xs text-[#9CA3AF]">{scheduleTarget.applicantName} · {scheduleTarget.job?.title}</p>
              </div>
              <button type="button" onClick={() => setScheduleTarget(null)} className="text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"><X className="h-5 w-5" /></button>
            </div>

            <form onSubmit={handleScheduleInterview} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Date & Time *</label>
                  <input type="datetime-local" required value={interviewForm.scheduledAt} onChange={(e) => setInterviewForm((p) => ({ ...p, scheduledAt: e.target.value }))} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Duration (min)</label>
                  <input type="number" min="10" max="480" value={interviewForm.durationMinutes} onChange={(e) => setInterviewForm((p) => ({ ...p, durationMinutes: e.target.value }))} className="input-field" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Mode</label>
                  <select value={interviewForm.mode} onChange={(e) => setInterviewForm((p) => ({ ...p, mode: e.target.value }))} className="input-field">
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Round</label>
                  <input value={interviewForm.round} onChange={(e) => setInterviewForm((p) => ({ ...p, round: e.target.value }))} className="input-field" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">
                  {interviewForm.mode === 'Online' ? 'Meeting Link *' : 'Interview Address *'}
                </label>
                <input required value={interviewForm.locationOrLink} onChange={(e) => setInterviewForm((p) => ({ ...p, locationOrLink: e.target.value }))} placeholder={interviewForm.mode === 'Online' ? 'https://meet.google.com/...' : 'Office address'} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Instructions</label>
                <textarea rows={2} value={interviewForm.instructions} onChange={(e) => setInterviewForm((p) => ({ ...p, instructions: e.target.value }))} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Message to Candidate</label>
                <textarea rows={2} value={interviewForm.message} onChange={(e) => setInterviewForm((p) => ({ ...p, message: e.target.value }))} className="input-field" />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setScheduleTarget(null)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={scheduling} className="btn-primary">
                  {scheduling && <Loader2 className="h-4 w-4 animate-spin" />}
                  Send Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruiterApplicantsPage;
