import { CheckCircle2, Lock, Trash2, X, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { jobService } from '../../services/jobService';
import { portalService } from '../../services/portalService';
import { extractApiError, formatDate } from '../../utils/formatters';

const AdminJobsPage = () => {
  const toast = useToast();
  const [jobs, setJobs] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await portalService.getAdminJobs(
        filter ? { approvalStatus: filter } : {}
      );
      setJobs(res.data?.jobs || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load jobs.'));
    } finally {
      setLoading(false);
    }
  }, [filter, toast]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleApproval = async (jobId, approvalStatus, reason = '') => {
    try {
      await portalService.approveJob(jobId, {
        approvalStatus,
        rejectionReason: reason,
      });
      toast.success(`Job ${approvalStatus}.`);
      setRejectTarget(null);
      setRejectionReason('');
      loadJobs();
    } catch (err) {
      toast.error(extractApiError(err, 'Action failed.'));
    }
  };

  const handleClose = async (jobId) => {
    try {
      await jobService.updateJob(jobId, { status: 'closed' });
      toast.info('Job closed.');
      loadJobs();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not close job.'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await jobService.deleteJob(deleteTarget._id);
      toast.info('Job removed.');
      setDeleteTarget(null);
      loadJobs();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not delete job.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {['', 'pending', 'approved', 'rejected'].map((s) => (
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
            {s || 'All Jobs'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading job postings..." />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#243044] bg-[#111827]/70 text-xs uppercase text-[#9CA3AF]">
              <tr>
                <th className="px-5 py-3.5">Job</th>
                <th className="px-5 py-3.5">Company</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Approval</th>
                <th className="px-5 py-3.5">Posted</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#243044]/60">
              {jobs.map((job) => (
                <tr key={job._id} className="hover:bg-[#1A2438]/60">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[#F9FAFB]">{job.title}</p>
                    <p className="text-xs text-[#9CA3AF]">
                      {job.location} · {job.employmentType}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-xs text-[#D1D5DB]">
                    {job.company?.name}
                    <div className="mt-1">
                      <StatusBadge status={job.company?.approvalStatus} />
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={job.status} />
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={job.approvalStatus} />
                  </td>
                  <td className="px-5 py-4 text-xs text-[#9CA3AF]">
                    {formatDate(job.createdAt)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleApproval(job._id, 'approved')}
                        title="Approve"
                        className="rounded-lg p-1.5 text-[#4ADE80] hover:bg-[#22C55E]/15 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectTarget(job);
                          setRejectionReason('');
                        }}
                        title="Reject"
                        className="rounded-lg p-1.5 text-[#F87171] hover:bg-[#EF4444]/15 cursor-pointer"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleClose(job._id)}
                        title="Close"
                        className="rounded-lg p-1.5 text-[#FBBF24] hover:bg-[#F59E0B]/15 cursor-pointer"
                      >
                        <Lock className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(job)}
                        title="Delete"
                        className="rounded-lg p-1.5 text-[#9CA3AF] hover:text-[#F87171] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-[#243044] bg-[#151D2E] p-6 space-y-4">
            <div className="flex items-start justify-between">
              <h3 className="text-base font-semibold text-[#F9FAFB]">
                Reject &ldquo;{rejectTarget.title}&rdquo;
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
                Rejection reason (optional, shown to recruiter)
              </label>
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain what needs to be updated..."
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
                  handleApproval(rejectTarget._id, 'rejected', rejectionReason)
                }
                className="btn-danger text-xs"
              >
                Reject Job
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete job posting?"
        message={`Permanently delete "${deleteTarget?.title}"? This cannot be undone.`}
        confirmText="Delete Job"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
};

export default AdminJobsPage;
