import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Send,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import CompanyLogo from '../../components/common/CompanyLogo';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { applicationService } from '../../services/applicationService';
import { jobService } from '../../services/jobService';
import {
  extractApiError,
  formatDate,
  getSafeExternalUrl,
} from '../../utils/formatters';

const JobDetailsPage = () => {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showApplyModal, setShowApplyModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applyForm, setApplyForm] = useState({
    applicantName: '',
    applicantEmail: '',
    applicantPhone: '',
    resumeId: '',
    coverLetter: '',
    answers: [],
  });

  const loadJob = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await jobService.getJobById(id);
      const data = response.data?.job;
      setJob(data);
      if (data && user) {
        const defaultResume =
          user.resumes?.find((r) => r.isDefault) || user.resumes?.[0];
        setApplyForm({
          applicantName: user.name || '',
          applicantEmail: user.email || '',
          applicantPhone: user.phone || '',
          resumeId: defaultResume?._id || '',
          coverLetter: '',
          answers: (data.questions || []).map((q) => ({ question: q, answer: '' })),
        });
      }
    } catch (err) {
      setError(extractApiError(err, 'Job listing not found.'));
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      if (job.isSaved) {
        await jobService.removeSavedJob(job._id);
        setJob((prev) => ({ ...prev, isSaved: false }));
        toast.info('Removed from saved jobs.');
      } else {
        await jobService.saveJob(job._id);
        setJob((prev) => ({ ...prev, isSaved: true }));
        toast.success('Job saved!');
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update saved job.'));
    }
  };

  const handleApplySubmit = async (event) => {
    event.preventDefault();
    if (!applyForm.resumeId) {
      toast.error('Please upload and select a PDF resume before applying.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await applicationService.apply({
        jobId: job._id,
        ...applyForm,
      });
      toast.success('Application submitted successfully!');
      setShowApplyModal(false);
      setJob((prev) => ({
        ...prev,
        hasApplied: true,
        existingApplication: response.data?.application,
      }));
    } catch (err) {
      toast.error(extractApiError(err, 'Could not submit application.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading job details..." />;

  if (error || !job) {
    return (
      <div className="card-surface mx-auto max-w-lg p-8 text-center">
        <p className="text-sm text-[#FCA5A5]">{error || 'Job not found.'}</p>
        <Link to="/jobs" className="btn-secondary mt-4">
          Back to Find Jobs
        </Link>
      </div>
    );
  }

  const company = job.company || job.companyId || {};
  const websiteUrl = getSafeExternalUrl(company.website);
  const deadlinePassed = job.deadline && new Date(job.deadline) < new Date();
  const canApply =
    (!isAuthenticated || user?.role === 'jobseeker') &&
    job.status === 'published' &&
    !deadlinePassed;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm text-[#9CA3AF] hover:text-[#F9FAFB]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Find Jobs
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Job Description */}
        <div className="space-y-5 lg:col-span-2">
          <div className="card-surface p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <CompanyLogo size="lg" name={company.name} logoUrl={company.logo?.url} />
                <div>
                  <h2 className="text-2xl font-bold text-[#F9FAFB]">{job.title}</h2>
                  <p className="mt-1 text-base font-medium text-[#A78BFA]">
                    {company.name}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-2.5 py-0.5 text-[#93C5FD]">
                      {job.employmentType}
                    </span>
                    <span className="rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-2.5 py-0.5 text-[#C4B5FD]">
                      {job.workMode}
                    </span>
                    <span className="rounded-full border border-[#243044] bg-[#0B0F19] px-2.5 py-0.5 text-[#D1D5DB]">
                      {job.experienceLevel}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#243044]/80 pt-5 text-xs sm:grid-cols-4">
              <div className="rounded-lg bg-[#0B0F19]/60 p-3">
                <span className="flex items-center gap-1 text-[#9CA3AF]"><MapPin className="h-3.5 w-3.5" /> Location</span>
                <p className="mt-1 font-medium text-[#F9FAFB]">{job.location}</p>
              </div>
              <div className="rounded-lg bg-[#0B0F19]/60 p-3">
                <span className="flex items-center gap-1 text-[#9CA3AF]"><DollarSign className="h-3.5 w-3.5" /> Salary</span>
                <p className="mt-1 font-medium text-[#F9FAFB]">{job.salaryRange || 'Not disclosed'}</p>
              </div>
              <div className="rounded-lg bg-[#0B0F19]/60 p-3">
                <span className="flex items-center gap-1 text-[#9CA3AF]"><Briefcase className="h-3.5 w-3.5" /> Experience</span>
                <p className="mt-1 font-medium text-[#F9FAFB]">{job.experienceRequired || '0-1 years'}</p>
              </div>
              <div className="rounded-lg bg-[#0B0F19]/60 p-3">
                <span className="flex items-center gap-1 text-[#9CA3AF]"><Users className="h-3.5 w-3.5" /> Vacancies</span>
                <p className="mt-1 font-medium text-[#F9FAFB]">{job.vacancies || 1}</p>
              </div>
            </div>
          </div>

          <div className="card-surface space-y-6 p-6">
            <div>
              <h3 className="text-base font-semibold text-[#F9FAFB]">Job Description</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#D1D5DB]">
                {job.description}
              </p>
            </div>

            {job.responsibilities?.length > 0 && (
              <div>
                <h3 className="text-base font-semibold text-[#F9FAFB]">Responsibilities</h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#D1D5DB]">
                  {job.responsibilities.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {job.qualifications?.length > 0 && (
              <div>
                <h3 className="text-base font-semibold text-[#F9FAFB]">Qualifications</h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#D1D5DB]">
                  {job.qualifications.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {job.skills?.length > 0 && (
              <div>
                <h3 className="text-base font-semibold text-[#F9FAFB]">Required Skills</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {job.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-[#243044] bg-[#0B0F19] px-3 py-1 text-xs font-medium text-[#C4B5FD]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action & Company Sidebar */}
        <div className="space-y-5">
          <div className="card-surface space-y-3 p-5">
            {job.hasApplied ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-lg border border-[#22C55E]/30 bg-[#22C55E]/10 p-3 text-sm font-medium text-[#4ADE80]">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  Already Applied
                </div>
                {job.existingApplication?._id && (
                  <Link
                    to={`/my-applications/${job.existingApplication._id}`}
                    className="btn-secondary w-full"
                  >
                    Track Application Status
                  </Link>
                )}
              </div>
            ) : canApply ? (
              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    navigate('/login');
                    return;
                  }
                  setShowApplyModal(true);
                }}
                className="btn-primary w-full py-3"
              >
                <Send className="h-4 w-4" />
                Apply Now
              </button>
            ) : (
              <p className="rounded-lg border border-[#243044] bg-[#0B0F19] p-3 text-center text-xs text-[#9CA3AF]">
                {deadlinePassed ? 'Application deadline has passed.' : 'Applications closed.'}
              </p>
            )}

            {(!isAuthenticated || user?.role === 'jobseeker') && (
              <button type="button" onClick={handleToggleSave} className="btn-secondary w-full">
                {job.isSaved ? (
                  <><BookmarkCheck className="h-4 w-4 text-[#A78BFA]" /> Saved</>
                ) : (
                  <><Bookmark className="h-4 w-4" /> Save Job</>
                )}
              </button>
            )}

            <div className="space-y-1.5 border-t border-[#243044]/70 pt-3 text-xs text-[#9CA3AF]">
              <p className="flex items-center justify-between">
                <span>Posted on</span>
                <span className="text-[#F9FAFB]">{formatDate(job.createdAt)}</span>
              </p>
              <p className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Deadline</span>
                <span className={deadlinePassed ? 'text-[#F87171]' : 'text-[#F9FAFB]'}>
                  {job.deadline ? formatDate(job.deadline) : 'Open'}
                </span>
              </p>
            </div>
          </div>

          <div className="card-surface space-y-3 p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F9FAFB]">
              <Building2 className="h-4 w-4 text-[#8B5CF6]" />
              About {company.name}
            </h3>
            {company.description && (
              <p className="text-xs leading-relaxed text-[#9CA3AF]">
                {company.description}
              </p>
            )}
            <div className="space-y-1.5 text-xs text-[#9CA3AF]">
              {company.industry && <p>Industry: <span className="text-[#F9FAFB]">{company.industry}</span></p>}
              {company.companySize && <p>Size: <span className="text-[#F9FAFB]">{company.companySize} employees</span></p>}
              {company.location && <p>HQ: <span className="text-[#F9FAFB]">{company.location}</span></p>}
            </div>
            {websiteUrl && (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary w-full text-xs"
              >
                <Globe className="h-3.5 w-3.5" />
                Visit Website
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Application Modal */}
      {showApplyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#243044] bg-[#151D2E] p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#F9FAFB]">
                  Apply for {job.title}
                </h3>
                <p className="text-xs text-[#9CA3AF]">{company.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowApplyModal(false)}
                className="rounded-lg p-1 text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!user?.resumes || user.resumes.length === 0 ? (
              <div className="space-y-4 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-5 text-center">
                <p className="text-sm font-medium text-[#FDE68A]">
                  You need a PDF resume uploaded before submitting an application.
                </p>
                <Link to="/profile" className="btn-primary">
                  Go to Profile & Upload Resume
                </Link>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Full Name *</label>
                    <input
                      required
                      value={applyForm.applicantName}
                      onChange={(e) => setApplyForm((p) => ({ ...p, applicantName: e.target.value }))}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Email *</label>
                    <input
                      required
                      type="email"
                      value={applyForm.applicantEmail}
                      onChange={(e) => setApplyForm((p) => ({ ...p, applicantEmail: e.target.value }))}
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Phone Number</label>
                    <input
                      value={applyForm.applicantPhone}
                      onChange={(e) => setApplyForm((p) => ({ ...p, applicantPhone: e.target.value }))}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Select Resume *</label>
                    <select
                      required
                      value={applyForm.resumeId}
                      onChange={(e) => setApplyForm((p) => ({ ...p, resumeId: e.target.value }))}
                      className="input-field"
                    >
                      {user.resumes.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.fileName} {r.isDefault ? '(Default)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">
                    Cover Letter <span className="text-[#9CA3AF]">(optional)</span>
                  </label>
                  <textarea
                    rows={4}
                    value={applyForm.coverLetter}
                    onChange={(e) => setApplyForm((p) => ({ ...p, coverLetter: e.target.value }))}
                    placeholder="Introduce yourself and explain why you're a great fit..."
                    className="input-field resize-y"
                  />
                </div>

                {applyForm.answers.length > 0 && (
                  <div className="space-y-3 border-t border-[#243044] pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                      Recruiter Questions
                    </p>
                    {applyForm.answers.map((qa, idx) => (
                      <div key={idx}>
                        <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">
                          {qa.question}
                        </label>
                        <input
                          value={qa.answer}
                          onChange={(e) =>
                            setApplyForm((prev) => ({
                              ...prev,
                              answers: prev.answers.map((item, i) =>
                                i === idx ? { ...item, answer: e.target.value } : item
                              ),
                            }))
                          }
                          className="input-field"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end gap-3 border-t border-[#243044] pt-4">
                  <button type="button" onClick={() => setShowApplyModal(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn-primary">
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Submit Application
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default JobDetailsPage;
