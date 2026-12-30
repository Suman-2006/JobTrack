import { Building2, Loader2, Save, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import CompanyLogo from '../../components/common/CompanyLogo';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { portalService } from '../../services/portalService';
import { COMPANY_SIZES } from '../../utils/constants';
import { extractApiError } from '../../utils/formatters';

const CompanyProfilePage = () => {
  const { updateCompany } = useAuth();
  const toast = useToast();
  const logoRef = useRef(null);

  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    website: '',
    location: '',
    industry: '',
    companySize: '',
    contactEmail: '',
    contactPhone: '',
  });

  useEffect(() => {
    (async () => {
      try {
        const res = await portalService.getMyCompany();
        const c = res.data?.company;
        if (c) {
          setCompany(c);
          updateCompany(c);
          setForm({
            name: c.name || '',
            description: c.description || '',
            website: c.website || '',
            location: c.location || '',
            industry: c.industry || '',
            companySize: c.companySize || '',
            contactEmail: c.contactEmail || '',
            contactPhone: c.contactPhone || '',
          });
        }
      } catch (err) {
        toast.error(extractApiError(err, 'Could not load company profile.'));
      } finally {
        setLoading(false);
      }
    })();
  }, [toast, updateCompany]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Company name is required.');
      return;
    }
    setSaving(true);
    try {
      const res = await portalService.saveMyCompany(form);
      setCompany(res.data.company);
      updateCompany(res.data.company);
      toast.success(res.message);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save company profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Please upload a JPEG, PNG, or WebP logo.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Logo must be 2 MB or smaller.');
      return;
    }
    setUploadingLogo(true);
    try {
      const res = await portalService.uploadCompanyLogo(file);
      setCompany(res.data.company);
      updateCompany(res.data.company);
      toast.success('Company logo updated!');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not upload logo.'));
    } finally {
      setUploadingLogo(false);
      if (logoRef.current) logoRef.current.value = '';
    }
  };

  if (loading) return <LoadingSpinner label="Loading company profile..." />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="card-surface flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <CompanyLogo size="lg" name={form.name || 'Company'} logoUrl={company?.logo?.url} />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-[#F9FAFB]">
                {company?.name || 'Create Your Company'}
              </h2>
              {company?.approvalStatus && <StatusBadge status={company.approvalStatus} />}
            </div>
            {company?.rejectionReason && (
              <p className="mt-1 text-xs text-[#FCA5A5]">
                Admin feedback: {company.rejectionReason}
              </p>
            )}
            <p className="mt-1 text-xs text-[#9CA3AF]">
              Save your company details first, then upload your logo.
            </p>
          </div>
        </div>

        <div>
          <input
            ref={logoRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleLogoUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={!company || uploadingLogo}
            onClick={() => logoRef.current?.click()}
            className="btn-secondary text-xs"
          >
            {uploadingLogo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            Upload Logo
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="card-surface space-y-4 p-6">
        <div className="flex items-center gap-2 border-b border-[#243044] pb-3">
          <Building2 className="h-4.5 w-4.5 text-[#8B5CF6]" />
          <h3 className="text-base font-semibold text-[#F9FAFB]">Company Details</h3>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Company Name *</label>
            <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Frigga Cloud" className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Industry</label>
            <input value={form.industry} onChange={(e) => setForm((p) => ({ ...p, industry: e.target.value }))} placeholder="Cloud / SaaS" className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Website</label>
            <input value={form.website} onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))} placeholder="https://..." className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Company Location</label>
            <input value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} placeholder="Bengaluru, India" className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Company Size</label>
            <select value={form.companySize} onChange={(e) => setForm((p) => ({ ...p, companySize: e.target.value }))} className="input-field">
              <option value="">Select size</option>
              {COMPANY_SIZES.map((s) => <option key={s} value={s}>{s} employees</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Contact Email</label>
            <input type="email" value={form.contactEmail} onChange={(e) => setForm((p) => ({ ...p, contactEmail: e.target.value }))} placeholder="hr@company.com" className="input-field" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Contact Phone</label>
            <input value={form.contactPhone} onChange={(e) => setForm((p) => ({ ...p, contactPhone: e.target.value }))} className="input-field" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Company Description</label>
            <textarea rows={4} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="Tell candidates about your mission, products, and engineering culture..." className="input-field resize-y" />
          </div>
        </div>

        <div className="flex justify-end border-t border-[#243044] pt-4">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {company ? 'Save Changes' : 'Create Company Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CompanyProfilePage;
