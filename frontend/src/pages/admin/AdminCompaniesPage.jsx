import { CheckCircle2, ExternalLink, X, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import CompanyLogo from '../../components/common/CompanyLogo';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { portalService } from '../../services/portalService';
import { extractApiError, getSafeExternalUrl } from '../../utils/formatters';

const AdminCompaniesPage = () => {
  const toast = useToast();
  const [companies, setCompanies] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    try {
      const res = await portalService.getAdminCompanies(
        filter ? { approvalStatus: filter } : {}
      );
      setCompanies(res.data?.companies || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load companies.'));
    } finally {
      setLoading(false);
    }
  }, [filter, toast]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const handleDecision = async (companyId, approvalStatus, reason = '') => {
    try {
      await portalService.approveCompany(companyId, {
        approvalStatus,
        rejectionReason: reason,
      });
      toast.success(`Company ${approvalStatus}.`);
      setRejectTarget(null);
      setRejectionReason('');
      loadCompanies();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update company approval.'));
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
            {s || 'All Companies'}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading companies..." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {companies.map((c) => {
            const website = getSafeExternalUrl(c.website);
            return (
              <div
                key={c._id}
                className="card-surface flex flex-col justify-between p-5 space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CompanyLogo name={c.name} logoUrl={c.logo?.url} />
                      <div>
                        <h3 className="text-base font-semibold text-[#F9FAFB]">
                          {c.name}
                        </h3>
                        <p className="text-xs text-[#9CA3AF]">
                          {c.industry || 'Industry N/A'} ·{' '}
                          {c.location || 'Location N/A'}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={c.approvalStatus} />
                  </div>
                  <p className="text-xs text-[#D1D5DB] line-clamp-2">
                    {c.description}
                  </p>
                  <p className="text-xs text-[#9CA3AF]">
                    Recruiter:{' '}
                    <span className="text-[#F9FAFB]">{c.recruiter?.name}</span> (
                    {c.recruiter?.email})
                  </p>
                  {website && (
                    <a
                      href={website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#A78BFA] hover:underline"
                    >
                      {c.website} <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="flex justify-end gap-2 border-t border-[#243044]/70 pt-3">
                  <button
                    type="button"
                    onClick={() => handleDecision(c._id, 'approved')}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectTarget(c);
                      setRejectionReason('');
                    }}
                    className="btn-secondary border-[#EF4444]/30 py-1.5 px-3 text-xs text-[#F87171] hover:bg-[#EF4444]/10"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </div>
            );
          })}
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
                Reject &ldquo;{rejectTarget.name}&rdquo;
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
                Rejection reason (optional)
              </label>
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain why the company profile was rejected..."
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
                  handleDecision(rejectTarget._id, 'rejected', rejectionReason)
                }
                className="btn-danger text-xs"
              >
                Reject Company
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCompaniesPage;
