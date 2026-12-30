import { CheckCircle2, X, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { portalService } from '../../services/portalService';
import { extractApiError, formatDate } from '../../utils/formatters';

const AdminApplicationsPage = () => {
  const toast = useToast();
  const [applications, setApplications] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [verificationNote, setVerificationNote] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await portalService.getAdminApplications(
        filter ? { verificationStatus: filter } : {}
      );
      setApplications(res.data?.applications || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load applications.'));
    } finally {
      setLoading(false);
    }
  }, [filter, toast]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const handleVerify = async (appId, verificationStatus, note = '') => {
    try {
      await portalService.verifyApplication(appId, {
        verificationStatus,
        verificationNote: note,
      });
      toast.success(
        verificationStatus === 'verified'
          ? 'Application verified and released to the recruiter dashboard.'
          : `Application verification marked as ${verificationStatus}.`
      );
      setRejectTarget(null);
      setVerificationNote('');
      loadApplications();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update verification status.'));
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-4 py-3 text-xs text-[#BFDBFE]">
        Recruiters can view full applicant details, resumes, and schedule interviews{' '}
        <strong>only after</strong> an application is verified here by an administrator.
      </div>

      <div className="flex flex-wrap gap-2">
        {['', 'pending', 'verified', 'rejected'].map((s) => (
          <button
            key={s || 'all'}
            type="button"
            onClick={() => setFilter(s)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
              filter === s
                ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#F9FAFB]'
                : 'border-[#243044] bg-[#151D2E] text-[#9CA3AF]'
            }`}
          >
            {s || 'All Applications'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading platform applications..." />
      ) : applications.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-[#9CA3AF]">
          No applications found for this filter.
        </div>
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#243044] bg-[#111827]/70 text-xs uppercase text-[#9CA3AF]">
              <tr>
                <th className="px-5 py-3.5">Applicant</th>
                <th className="px-5 py-3.5">Job</th>
                <th className="px-5 py-3.5">Company</th>
                <th className="px-5 py-3.5">Stage</th>
                <th className="px-5 py-3.5">Verification</th>
                <th className="px-5 py-3.5">Submitted</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#243044]/60">
              {applications.map((app) => {
                const vStatus = app.verificationStatus || 'pending';
                return (
                  <tr key={app._id} className="hover:bg-[#1A2438]/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#F9FAFB]">{app.applicantName}</p>
                      <p className="text-xs text-[#9CA3AF]">{app.applicantEmail}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#D1D5DB]">{app.job?.title}</td>
                    <td className="px-5 py-4 text-xs text-[#A78BFA]">{app.company?.name}</td>
                    <td className="px-5 py-4"><StatusBadge status={app.status} /></td>
                    <td className="px-5 py-4">
                      <StatusBadge
                        status={vStatus}
                        label={
                          vStatus === 'verified'
                            ? 'Verified'
                            : vStatus === 'rejected'
                            ? 'Rejected'
                            : 'Pending'
                        }
                      />
                    </td>
                    <td className="px-5 py-4 text-xs text-[#9CA3AF]">{formatDate(app.createdAt)}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {vStatus !== 'verified' && (
                          <button
                            type="button"
                            onClick={() => handleVerify(app._id, 'verified')}
                            title="Verify & send to recruiter"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-1 text-xs font-medium text-[#4ADE80] hover:bg-[#22C55E]/20 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                          </button>
                        )}
                        {vStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => {
                              setRejectTarget(app);
                              setVerificationNote('');
                            }}
                            title="Reject verification"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-2.5 py-1 text-xs font-medium text-[#F87171] hover:bg-[#EF4444]/20 cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-[#243044] bg-[#151D2E] p-6 space-y-4">
            <div className="flex items-start justify-between">
              <h3 className="text-base font-semibold text-[#F9FAFB]">
                Reject Verification — {rejectTarget.applicantName}
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#9CA3AF]">
                Reason (optional, shared with applicant)
              </label>
              <textarea
                rows={3}
                value={verificationNote}
                onChange={(e) => setVerificationNote(e.target.value)}
                placeholder="e.g., Incomplete resume or invalid details..."
                className="input-field resize-y"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  handleVerify(rejectTarget._id, 'rejected', verificationNote)
                }
                className="btn-danger text-xs"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminApplicationsPage;
