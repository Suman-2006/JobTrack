import { ArrowLeft, Loader2, Save, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { jobService } from '../../services/jobService';
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  WORK_MODES,
} from '../../utils/constants';
import { extractApiError, toDateInputValue } from '../../utils/formatters';

const JobFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    responsibilitiesText: '',
    qualificationsText: '',
    skillsText: '',
    experienceRequired: '0-1 years',
    experienceLevel: 'Entry Level',
    salaryMin: '',
    salaryMax: '',
    salaryRange: '',
    employmentType: 'Full-time',
    workMode: 'Remote',
    location: '',
    vacancies: 1,
    deadline: '',
    questionsText: '',
    status: 'published',
  });

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const res = await jobService.getJobById(id);
        const j = res.data?.job;
        if (j) {
          setForm({
            title: j.title || '',
            description: j.description || '',
            responsibilitiesText: (j.responsibilities || []).join('\n'),
            qualificationsText: (j.qualifications || []).join('\n'),
            skillsText: (j.skills || []).join(', '),
            experienceRequired: j.experienceRequired || '',
            experienceLevel: j.experienceLevel || 'Entry Level',
            salaryMin: j.salaryMin ?? '',
            salaryMax: j.salaryMax ?? '',
            salaryRange: j.salaryRange || '',
            employmentType: j.employmentType || 'Full-time',
            workMode: j.workMode || 'Remote',
            location: j.location || '',
            vacancies: j.vacancies || 1,
            deadline: toDateInputValue(j.deadline),
            questionsText: (j.questions || []).join('\n'),
            status: j.status || 'draft',
          });
        }
      } catch (err) {
        toast.error(extractApiError(err, 'Could not load job posting.'));
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit, toast]);

  const submitWithStatus = async (statusOverride) => {
    if (!form.title.trim() || !form.description.trim() || !form.location.trim()) {
      toast.error('Job title, description, and location are required.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        responsibilities: form.responsibilitiesText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
        qualifications: form.qualificationsText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
        skills: form.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        experienceRequired: form.experienceRequired.trim(),
        experienceLevel: form.experienceLevel,
        salaryMin: form.salaryMin === '' ? null : Number(form.salaryMin),
        salaryMax: form.salaryMax === '' ? null : Number(form.salaryMax),
        salaryRange: form.salaryRange.trim(),
        employmentType: form.employmentType,
        workMode: form.workMode,
        location: form.location.trim(),
        vacancies: Number(form.vacancies) || 1,
        deadline: form.deadline || null,
        questions: form.questionsText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
        status: statusOverride,
      };

      const res = isEdit
        ? await jobService.updateJob(id, payload)
        : await jobService.createJob(payload);
      toast.success(res.message);
      navigate('/recruiter/jobs');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not save job posting.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading job posting..." />;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/recruiter/jobs" className="inline-flex items-center gap-1.5 text-sm text-[#9CA3AF] hover:text-[#F9FAFB]">
        <ArrowLeft className="h-4 w-4" /> Back to Manage Jobs
      </Link>

      <div className="card-surface space-y-5 p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Job Title *</label>
            <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="MERN Stack Developer Intern" className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Employment Type</label>
            <select value={form.employmentType} onChange={(e) => setForm((p) => ({ ...p, employmentType: e.target.value }))} className="input-field">
              {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Work Mode</label>
            <select value={form.workMode} onChange={(e) => setForm((p) => ({ ...p, workMode: e.target.value }))} className="input-field">
              {WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Location *</label>
            <input value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} placeholder="Remote / Bengaluru" className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Experience Level</label>
            <select value={form.experienceLevel} onChange={(e) => setForm((p) => ({ ...p, experienceLevel: e.target.value }))} className="input-field">
              {EXPERIENCE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Experience Required</label>
            <input value={form.experienceRequired} onChange={(e) => setForm((p) => ({ ...p, experienceRequired: e.target.value }))} placeholder="0-2 years" className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Number of Vacancies</label>
            <input type="number" min="1" value={form.vacancies} onChange={(e) => setForm((p) => ({ ...p, vacancies: e.target.value }))} className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Min Salary (optional)</label>
            <input type="number" min="0" value={form.salaryMin} onChange={(e) => setForm((p) => ({ ...p, salaryMin: e.target.value }))} className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Max Salary (optional)</label>
            <input type="number" min="0" value={form.salaryMax} onChange={(e) => setForm((p) => ({ ...p, salaryMax: e.target.value }))} className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Display Salary Range (optional)</label>
            <input value={form.salaryRange} onChange={(e) => setForm((p) => ({ ...p, salaryRange: e.target.value }))} placeholder="₹25k – ₹40k / month" className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Application Deadline</label>
            <input type="date" value={form.deadline} onChange={(e) => setForm((p) => ({ ...p, deadline: e.target.value }))} className="input-field" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Required Skills (comma-separated)</label>
            <input value={form.skillsText} onChange={(e) => setForm((p) => ({ ...p, skillsText: e.target.value }))} placeholder="React, Node.js, MongoDB, Express" className="input-field" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Job Description *</label>
            <textarea rows={4} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input-field resize-y" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Responsibilities (one per line)</label>
            <textarea rows={3} value={form.responsibilitiesText} onChange={(e) => setForm((p) => ({ ...p, responsibilitiesText: e.target.value }))} className="input-field resize-y" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Qualifications (one per line)</label>
            <textarea rows={3} value={form.qualificationsText} onChange={(e) => setForm((p) => ({ ...p, qualificationsText: e.target.value }))} className="input-field resize-y" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Screening Questions (optional, one per line)</label>
            <textarea rows={2} value={form.questionsText} onChange={(e) => setForm((p) => ({ ...p, questionsText: e.target.value }))} placeholder="Share your GitHub portfolio link" className="input-field resize-y" />
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t border-[#243044] pt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={() => submitWithStatus('draft')}
            className="btn-secondary"
          >
            <Save className="h-4 w-4" /> Save as Draft
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => submitWithStatus('published')}
            className="btn-primary"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {isEdit ? 'Save & Publish' : 'Publish Job'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default JobFormPage;
