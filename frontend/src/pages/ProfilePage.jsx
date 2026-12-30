import {
  Camera,
  Check,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ResumePreviewModal from '../components/common/ResumePreviewModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { extractApiError, getInitials } from '../utils/formatters';
import {
  extractBlobApiError,
  triggerPdfDownload,
  verifyPdfBlob,
} from '../utils/resumeHelper';

const formatFileSize = (bytes = 0) => {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const photoInputRef = useRef(null);
  const resumeInputRef = useRef(null);
  const replaceResumeInputRef = useRef(null);

  const [pendingPhotoFile, setPendingPhotoFile] = useState(null);
  const [pendingPhotoPreview, setPendingPhotoPreview] = useState('');
  const [photoProgress, setPhotoProgress] = useState(0);
  const [resumeProgress, setResumeProgress] = useState(0);
  const [replaceTargetId, setReplaceTargetId] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [previewState, setPreviewState] = useState({
    isOpen: false,
    blobUrl: '',
    pdfBlob: null,
    fileName: '',
  });
  const [loadingResumeId, setLoadingResumeId] = useState(null);

  useEffect(() => {
    return () => {
      if (previewState.blobUrl) {
        URL.revokeObjectURL(previewState.blobUrl);
      }
    };
  }, [previewState.blobUrl]);

  useEffect(() => {
    return () => {
      if (pendingPhotoPreview) {
        URL.revokeObjectURL(pendingPhotoPreview);
      }
    };
  }, [pendingPhotoPreview]);

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    location: user?.location || '',
    headline: user?.headline || '',
    careerObjective: user?.careerObjective || '',
    linkedinUrl: user?.linkedinUrl || '',
    githubUrl: user?.githubUrl || '',
    skillsText: (user?.skills || []).join(', '),
    certificationsText: (user?.certifications || []).join('\n'),
    education: user?.education || [],
    experience: user?.experience || [],
  });

  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        location: form.location.trim(),
        headline: form.headline.trim(),
        careerObjective: form.careerObjective.trim(),
        linkedinUrl: form.linkedinUrl.trim(),
        githubUrl: form.githubUrl.trim(),
        skills: form.skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        certifications: form.certificationsText
          .split(/\r?\n/)
          .map((c) => c.trim())
          .filter(Boolean),
        education: form.education.filter((e) => e.institution && e.degree),
        experience: form.experience.filter((e) => e.company && e.role),
      };
      const response = await authService.updateProfile(payload);
      updateUser(response.data.user);
      toast.success('Profile saved successfully!');
    } catch (error) {
      toast.error(extractApiError(error, 'Could not save profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      const msg = 'Please select a JPEG, PNG, or WebP image.';
      setUploadError(msg);
      toast.error(msg);
      event.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      const msg = 'Profile picture must be 2 MB or smaller.';
      setUploadError(msg);
      toast.error(msg);
      event.target.value = '';
      return;
    }
    if (pendingPhotoPreview) {
      URL.revokeObjectURL(pendingPhotoPreview);
    }
    setPendingPhotoFile(file);
    setPendingPhotoPreview(URL.createObjectURL(file));
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handleCancelPhotoPreview = () => {
    if (pendingPhotoPreview) {
      URL.revokeObjectURL(pendingPhotoPreview);
    }
    setPendingPhotoFile(null);
    setPendingPhotoPreview('');
    setPhotoProgress(0);
  };

  const handleConfirmPhotoUpload = async () => {
    if (!pendingPhotoFile) return;
    setUploadingPhoto(true);
    setPhotoProgress(0);
    setUploadError('');
    try {
      const response = await authService.uploadProfilePicture(
        pendingPhotoFile,
        (progressEvent) => {
          if (progressEvent.total) {
            setPhotoProgress(
              Math.round((progressEvent.loaded * 100) / progressEvent.total)
            );
          }
        }
      );
      if (response?.success && response.data?.user) {
        updateUser(response.data.user);
        toast.success('Profile picture updated!');
        handleCancelPhotoPreview();
      } else {
        throw new Error(response?.message || 'Upload did not complete.');
      }
    } catch (error) {
      const msg = extractApiError(error, 'Failed to upload profile picture.');
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    setUploadingPhoto(true);
    setUploadError('');
    try {
      const response = await authService.removeProfilePicture();
      if (response?.success && response.data?.user) {
        updateUser(response.data.user);
        toast.info('Profile picture removed.');
      }
    } catch (error) {
      const msg = extractApiError(error, 'Could not remove photo.');
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleResumeUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError('');
    if (file.type !== 'application/pdf' || !/\.pdf$/i.test(file.name)) {
      const msg = 'Only PDF resume files are allowed.';
      setUploadError(msg);
      toast.error(msg);
      if (resumeInputRef.current) resumeInputRef.current.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      const msg = 'Resume must be 5 MB or smaller.';
      setUploadError(msg);
      toast.error(msg);
      if (resumeInputRef.current) resumeInputRef.current.value = '';
      return;
    }
    setUploadingResume(true);
    setResumeProgress(0);
    try {
      const response = await authService.uploadResume(
        file,
        !user?.resumes?.length,
        (progressEvent) => {
          if (progressEvent.total) {
            setResumeProgress(
              Math.round((progressEvent.loaded * 100) / progressEvent.total)
            );
          }
        }
      );
      if (response?.success && response.data?.user) {
        updateUser(response.data.user);
        toast.success('Resume uploaded securely!');
      } else {
        throw new Error(response?.message || 'Resume upload did not complete.');
      }
    } catch (error) {
      const msg = extractApiError(error, 'Resume upload failed.');
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setUploadingResume(false);
      setResumeProgress(0);
      if (resumeInputRef.current) resumeInputRef.current.value = '';
    }
  };

  const handleReplaceResumeFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !replaceTargetId) return;
    setUploadError('');
    if (file.type !== 'application/pdf' || !/\.pdf$/i.test(file.name)) {
      const msg = 'Only PDF resume files are allowed.';
      setUploadError(msg);
      toast.error(msg);
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      const msg = 'Resume must be 5 MB or smaller.';
      setUploadError(msg);
      toast.error(msg);
      event.target.value = '';
      return;
    }
    setUploadingResume(true);
    setResumeProgress(0);
    try {
      const response = await authService.replaceResume(
        replaceTargetId,
        file,
        (progressEvent) => {
          if (progressEvent.total) {
            setResumeProgress(
              Math.round((progressEvent.loaded * 100) / progressEvent.total)
            );
          }
        }
      );
      if (response?.success && response.data?.user) {
        updateUser(response.data.user);
        toast.success('Resume replaced successfully!');
      } else {
        throw new Error(response?.message || 'Resume replace did not complete.');
      }
    } catch (error) {
      const msg = extractApiError(error, 'Could not replace resume.');
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setUploadingResume(false);
      setResumeProgress(0);
      setReplaceTargetId(null);
      if (replaceResumeInputRef.current) replaceResumeInputRef.current.value = '';
    }
  };

  const closePreview = () => {
    if (previewState.blobUrl) {
      URL.revokeObjectURL(previewState.blobUrl);
    }
    setPreviewState({ isOpen: false, blobUrl: '', pdfBlob: null, fileName: '' });
  };

  const handleResumeAction = async (resumeId, action, fileName = 'resume.pdf') => {
    setUploadError('');
    try {
      if (action === 'default') {
        const response = await authService.setDefaultResume(resumeId);
        updateUser(response.data.user);
        toast.success('Default resume updated.');
      } else if (action === 'delete') {
        const response = await authService.deleteResume(resumeId);
        updateUser(response.data.user);
        if (previewState.isOpen) closePreview();
        toast.info('Resume deleted.');
      } else {
        setLoadingResumeId(resumeId);
        const rawBlob = await authService.fetchResumeBlob(
          resumeId,
          action === 'download'
        );
        const pdfBlob = await verifyPdfBlob(rawBlob);

        if (action === 'download') {
          triggerPdfDownload(pdfBlob, fileName);
        } else {
          if (previewState.blobUrl) {
            URL.revokeObjectURL(previewState.blobUrl);
          }
          const blobUrl = URL.createObjectURL(pdfBlob);
          setPreviewState({
            isOpen: true,
            blobUrl,
            pdfBlob,
            fileName,
          });
        }
      }
    } catch (error) {
      const msg = await extractBlobApiError(
        error,
        'Unable to access resume file. Please try again.'
      );
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setLoadingResumeId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {uploadError && (
        <div
          role="alert"
          className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#FCA5A5]"
        >
          {uploadError}
        </div>
      )}

      {/* Photo & Resume Header */}
      <div className="card-surface flex flex-col items-start gap-6 p-6 sm:flex-row sm:items-center">
        <div className="relative">
          {pendingPhotoPreview || user?.profilePicture?.url ? (
            <img
              src={pendingPhotoPreview || user.profilePicture.url}
              alt={user?.name}
              className={`h-20 w-20 rounded-2xl border object-cover ${
                pendingPhotoPreview ? 'border-[#8B5CF6] ring-2 ring-[#8B5CF6]/40' : 'border-[#243044]'
              }`}
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#8B5CF6]/20 text-2xl font-bold text-[#C4B5FD]">
              {getInitials(user?.name)}
            </div>
          )}
        </div>

        <div className="flex-1 space-y-2">
          <h2 className="text-xl font-bold text-[#F9FAFB]">{user?.name}</h2>
          <p className="text-sm text-[#9CA3AF]">{user?.email}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoSelect}
              className="hidden"
            />
            {pendingPhotoPreview ? (
              <>
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={handleConfirmPhotoUpload}
                  className="btn-primary text-xs"
                >
                  {uploadingPhoto ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  {uploadingPhoto ? `Uploading ${photoProgress}%` : 'Save Photo'}
                </button>
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={handleCancelPhotoPreview}
                  className="btn-secondary text-xs"
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => photoInputRef.current?.click()}
                  className="btn-secondary text-xs"
                >
                  {uploadingPhoto ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                  {user?.profilePicture?.url ? 'Change Photo' : 'Upload Photo'}
                </button>
                {user?.profilePicture?.url && (
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={handleRemovePhoto}
                    className="btn-secondary text-xs text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                )}
              </>
            )}
          </div>
          {uploadingPhoto && photoProgress > 0 && (
            <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[#0B0F19]">
              <div
                className="h-full bg-[#8B5CF6] transition-all duration-150"
                style={{ width: `${photoProgress}%` }}
              />
            </div>
          )}
          <p className="text-[11px] text-[#6B7280]">
            {pendingPhotoPreview
              ? 'Preview ready — click "Save Photo" to upload to Cloudinary.'
              : 'JPEG, PNG, or WebP · Max 2 MB (stored in Cloudinary)'}
          </p>
        </div>
      </div>

      {/* Resume Management */}
      <div className="card-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#F9FAFB]">My Resumes (PDF)</h3>
            <p className="text-xs text-[#9CA3AF]">
              Stored privately in Cloudinary. Only recruiters you apply to can view your submitted resume.
            </p>
          </div>
          <div>
            <input
              ref={resumeInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleResumeUpload}
              className="hidden"
            />
            <input
              ref={replaceResumeInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleReplaceResumeFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingResume}
              onClick={() => resumeInputRef.current?.click()}
              className="btn-primary text-xs"
            >
              {uploadingResume ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {uploadingResume ? `Uploading ${resumeProgress}%` : 'Upload PDF Resume'}
            </button>
          </div>
        </div>

        {uploadingResume && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[#C4B5FD]">
              <span>Uploading resume...</span>
              <span>{resumeProgress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B0F19]">
              <div
                className="h-full bg-[#8B5CF6] transition-all duration-150"
                style={{ width: `${resumeProgress}%` }}
              />
            </div>
          </div>
        )}

        {!user?.resumes || user.resumes.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#243044] p-6 text-center text-xs text-[#9CA3AF]">
            No resumes uploaded yet. Max 5 MB per PDF (up to 5 resumes).
          </div>
        ) : (
          <div className="divide-y divide-[#243044]/70 rounded-lg border border-[#243044]">
            {user.resumes.map((resume) => (
              <div
                key={resume._id}
                className="flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#8B5CF6]/15 text-[#A78BFA]">
                    <FileText className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-[#F9FAFB]">
                        {resume.fileName}
                      </p>
                      {resume.isDefault && (
                        <span className="rounded-full bg-[#22C55E]/15 px-2 py-0.5 text-[10px] font-medium text-[#4ADE80]">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6B7280]">{formatFileSize(resume.size)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!resume.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleResumeAction(resume._id, 'default')}
                      className="rounded-lg border border-[#243044] px-2.5 py-1 text-xs text-[#D1D5DB] hover:bg-[#1F2937] cursor-pointer"
                    >
                      <Star className="mr-1 inline h-3 w-3" /> Set Default
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={loadingResumeId === resume._id}
                    onClick={() =>
                      handleResumeAction(resume._id, 'preview', resume.fileName)
                    }
                    className="rounded-lg border border-[#243044] px-2.5 py-1 text-xs text-[#D1D5DB] hover:bg-[#1F2937] disabled:opacity-60 cursor-pointer"
                  >
                    {loadingResumeId === resume._id ? (
                      <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />
                    ) : (
                      <ExternalLink className="mr-1 inline h-3 w-3" />
                    )}
                    Preview
                  </button>
                  <button
                    type="button"
                    disabled={uploadingResume}
                    onClick={() => {
                      setReplaceTargetId(resume._id);
                      replaceResumeInputRef.current?.click();
                    }}
                    className="rounded-lg border border-[#243044] px-2.5 py-1 text-xs text-[#D1D5DB] hover:bg-[#1F2937] cursor-pointer"
                  >
                    <RefreshCw className="mr-1 inline h-3 w-3" /> Replace
                  </button>
                  <button
                    type="button"
                    disabled={loadingResumeId === resume._id}
                    onClick={() =>
                      handleResumeAction(resume._id, 'download', resume.fileName)
                    }
                    className="rounded-lg border border-[#243044] px-2.5 py-1 text-xs text-[#D1D5DB] hover:bg-[#1F2937] disabled:opacity-60 cursor-pointer"
                  >
                    <Download className="mr-1 inline h-3 w-3" /> Download
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResumeAction(resume._id, 'delete')}
                    className="rounded-lg border border-[#EF4444]/30 px-2.5 py-1 text-xs text-[#F87171] hover:bg-[#EF4444]/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full Profile Form */}
      <form onSubmit={handleSaveProfile} className="card-surface space-y-6 p-6">
        <h3 className="text-base font-semibold text-[#F9FAFB]">Professional Details</h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Full Name</label>
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Phone Number</label>
            <input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="+91 ..." className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Location</label>
            <input value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} placeholder="Bengaluru, India" className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Professional Headline</label>
            <input value={form.headline} onChange={(e) => setForm((p) => ({ ...p, headline: e.target.value }))} placeholder="MERN Stack Developer" className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">LinkedIn URL</label>
            <input value={form.linkedinUrl} onChange={(e) => setForm((p) => ({ ...p, linkedinUrl: e.target.value }))} placeholder="https://linkedin.com/in/..." className="input-field" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">GitHub URL</label>
            <input value={form.githubUrl} onChange={(e) => setForm((p) => ({ ...p, githubUrl: e.target.value }))} placeholder="https://github.com/..." className="input-field" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Career Objective / Summary</label>
            <textarea rows={3} value={form.careerObjective} onChange={(e) => setForm((p) => ({ ...p, careerObjective: e.target.value }))} className="input-field resize-y" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Technical Skills (comma-separated)</label>
            <input value={form.skillsText} onChange={(e) => setForm((p) => ({ ...p, skillsText: e.target.value }))} placeholder="React, Node.js, Express, MongoDB, Tailwind CSS" className="input-field" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#F9FAFB]">Certifications (one per line)</label>
            <textarea rows={2} value={form.certificationsText} onChange={(e) => setForm((p) => ({ ...p, certificationsText: e.target.value }))} className="input-field resize-y" />
          </div>
        </div>

        {/* Education */}
        <div className="space-y-3 border-t border-[#243044] pt-5">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[#F9FAFB]">Education</h4>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  education: [
                    ...p.education,
                    { institution: '', degree: '', fieldOfStudy: '', startYear: '', endYear: '', grade: '' },
                  ],
                }))
              }
              className="btn-secondary text-xs py-1.5"
            >
              <Plus className="h-3.5 w-3.5" /> Add Education
            </button>
          </div>
          {form.education.map((edu, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-3 rounded-lg border border-[#243044] bg-[#0B0F19]/50 p-4 sm:grid-cols-3">
              <input placeholder="Institution *" value={edu.institution} onChange={(e) => setForm((p) => ({ ...p, education: p.education.map((x, i) => (i === idx ? { ...x, institution: e.target.value } : x)) }))} className="input-field" />
              <input placeholder="Degree *" value={edu.degree} onChange={(e) => setForm((p) => ({ ...p, education: p.education.map((x, i) => (i === idx ? { ...x, degree: e.target.value } : x)) }))} className="input-field" />
              <input placeholder="Field of Study" value={edu.fieldOfStudy} onChange={(e) => setForm((p) => ({ ...p, education: p.education.map((x, i) => (i === idx ? { ...x, fieldOfStudy: e.target.value } : x)) }))} className="input-field" />
              <input placeholder="Start Year" value={edu.startYear} onChange={(e) => setForm((p) => ({ ...p, education: p.education.map((x, i) => (i === idx ? { ...x, startYear: e.target.value } : x)) }))} className="input-field" />
              <input placeholder="End Year" value={edu.endYear} onChange={(e) => setForm((p) => ({ ...p, education: p.education.map((x, i) => (i === idx ? { ...x, endYear: e.target.value } : x)) }))} className="input-field" />
              <div className="flex gap-2">
                <input placeholder="GPA / Grade" value={edu.grade} onChange={(e) => setForm((p) => ({ ...p, education: p.education.map((x, i) => (i === idx ? { ...x, grade: e.target.value } : x)) }))} className="input-field" />
                <button type="button" onClick={() => setForm((p) => ({ ...p, education: p.education.filter((_, i) => i !== idx) }))} className="rounded-lg border border-[#EF4444]/30 px-2.5 text-[#F87171] cursor-pointer"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>

        {/* Work Experience */}
        <div className="space-y-3 border-t border-[#243044] pt-5">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[#F9FAFB]">Work Experience</h4>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  experience: [
                    ...p.experience,
                    { company: '', role: '', location: '', startDate: '', endDate: '', current: false, description: '' },
                  ],
                }))
              }
              className="btn-secondary text-xs py-1.5"
            >
              <Plus className="h-3.5 w-3.5" /> Add Experience
            </button>
          </div>
          {form.experience.map((exp, idx) => (
            <div key={idx} className="space-y-3 rounded-lg border border-[#243044] bg-[#0B0F19]/50 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input placeholder="Company *" value={exp.company} onChange={(e) => setForm((p) => ({ ...p, experience: p.experience.map((x, i) => (i === idx ? { ...x, company: e.target.value } : x)) }))} className="input-field" />
                <input placeholder="Role *" value={exp.role} onChange={(e) => setForm((p) => ({ ...p, experience: p.experience.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)) }))} className="input-field" />
                <input placeholder="Start (e.g., Jun 2025)" value={exp.startDate} onChange={(e) => setForm((p) => ({ ...p, experience: p.experience.map((x, i) => (i === idx ? { ...x, startDate: e.target.value } : x)) }))} className="input-field" />
                <div className="flex gap-2">
                  <input placeholder="End (or Present)" value={exp.endDate} onChange={(e) => setForm((p) => ({ ...p, experience: p.experience.map((x, i) => (i === idx ? { ...x, endDate: e.target.value } : x)) }))} className="input-field" />
                  <button type="button" onClick={() => setForm((p) => ({ ...p, experience: p.experience.filter((_, i) => i !== idx) }))} className="rounded-lg border border-[#EF4444]/30 px-2.5 text-[#F87171] cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <textarea rows={2} placeholder="Key contributions..." value={exp.description} onChange={(e) => setForm((p) => ({ ...p, experience: p.experience.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)) }))} className="input-field resize-y" />
            </div>
          ))}
        </div>

        <div className="flex justify-end border-t border-[#243044] pt-4">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile
          </button>
        </div>
      </form>

      <ResumePreviewModal
        isOpen={previewState.isOpen}
        blobUrl={previewState.blobUrl}
        fileName={previewState.fileName}
        onDownload={() =>
          previewState.pdfBlob &&
          triggerPdfDownload(previewState.pdfBlob, previewState.fileName)
        }
        onClose={closePreview}
      />
    </div>
  );
};

export default ProfilePage;
