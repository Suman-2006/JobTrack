import {
  Briefcase,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { jobService } from '../../services/jobService';
import { portalService } from '../../services/portalService';
import { extractApiError, formatDate } from '../../utils/formatters';

const RecruiterJobsPage = () => {
  const toast = useToast();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await portalService.getRecruiterJobs();
      setJobs(res.data?.jobs || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load jobs.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleToggleStatus = async (job, nextStatus) => {
    try {
      await jobService.updateJob(job._id, { status: nextStatus });
      toast.success(`Job marked as ${nextStatus}.`);
      loadJobs();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update job status.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await jobService.deleteJob(deleteTarget._id);
      toast.success('Job posting deleted.');
      setDeleteTarget(null);
      loadJobs();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not delete job.'));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your job postings..." />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#9CA3AF]">
          {jobs.length} job posting{jobs.length === 1 ? '' : 's'}
        </p>
        <Link to="/recruiter/jobs/new" className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Post a Job
        </Link>
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs posted yet"
          description="Create your first job vacancy as a draft or publish it for admin approval."
          action={
            <Link to="/recruiter/jobs/new" className="btn-primary">
              <Plus className="h-4 w-4" /> Post First Job
            </Link>
          }
        />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#243044] bg-[#111827]/70 text-xs uppercase text-[#9CA3AF]">
              <tr>
                <th className="px-5 py-3.5">Job Title</th>
                <th className="px-5 py-3.5">Type / Mode</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Approval</th>
                <th className="px-5 py-3.5">Applicants</th>
                <th className="px-5 py-3.5">Posted</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#243044]/60">
              {jobs.map((job) => (
                <tr key={job._id} className="hover:bg-[#1A2438]/60">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[#F9FAFB]">{job.title}</p>
                    <p className="text-xs text-[#9CA3AF]">{job.location}</p>
                  </td>
                  <td className="px-5 py-4 text-xs text-[#D1D5DB]">
                    {job.employmentType} · {job.workMode}
                  </td>
                  <td className="px-5 py-4"><StatusBadge status={job.status} /></td>
                  <td className="px-5 py-4">
                    <StatusBadge status={job.approvalStatus} />
                    {job.rejectionReason && (
                      <p className="mt-1 max-w-[160px] truncate text-[10px] text-[#FCA5A5]" title={job.rejectionReason}>
                        {job.rejectionReason}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <Link
                      to={`/recruiter/applicants?jobId=${job._id}`}
                      className="inline-flex items-center gap-1 font-medium text-[#A78BFA] hover:underline"
                    >
                      <Users className="h-3.5 w-3.5" /> {job.applicantsCount || 0}
                    </Link>
                  </td>
                  <td className="px-5 py-4 text-xs text-[#9CA3AF]">{formatDate(job.createdAt)}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        to={`/recruiter/jobs/${job._id}/edit`}
                        title="Edit job"
                        className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#8B5CF6]/15 hover:text-[#A78BFA]"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      {job.status === 'published' ? (
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(job, 'closed')}
                          title="Close job"
                          className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#F59E0B]/15 hover:text-[#FBBF24] cursor-pointer"
                        >
                          <Lock className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(job, 'published')}
                          title="Publish / Reopen job"
                          className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#22C55E]/15 hover:text-[#4ADE80] cursor-pointer"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(job)}
                        title="Delete job"
                        className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#EF4444]/15 hover:text-[#F87171] cursor-pointer"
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

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete job posting?"
        message={`Permanently delete "${deleteTarget?.title}"?`}
        confirmText="Delete Job"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
};

export default RecruiterJobsPage;
