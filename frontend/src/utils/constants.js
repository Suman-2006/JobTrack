export const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Interview Completed',
  'Selected',
  'Rejected',
  'Withdrawn',
];

export const TIMELINE_ORDER = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Interview Completed',
  'Selected',
];

export const EMPLOYMENT_TYPES = [
  'Full-time',
  'Part-time',
  'Internship',
  'Contract',
];

export const WORK_MODES = ['Remote', 'Hybrid', 'On-site'];

export const EXPERIENCE_LEVELS = [
  'Fresher',
  'Entry Level',
  'Mid Level',
  'Senior',
  'Lead',
];

export const COMPANY_SIZES = [
  '1-10',
  '11-50',
  '51-200',
  '201-500',
  '501-1000',
  '1000+',
];

export const INTERVIEW_MODES = ['Online', 'Offline'];
export const INTERVIEW_STATUSES = ['Scheduled', 'Rescheduled', 'Completed', 'Cancelled'];

export const STATUS_STYLES = {
  // Application statuses
  Applied: {
    badge: 'bg-[#3B82F6]/15 text-[#60A5FA] border-[#3B82F6]/30',
    dot: 'bg-[#3B82F6]',
    chart: '#3B82F6',
  },
  'Under Review': {
    badge: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/30',
    dot: 'bg-[#F59E0B]',
    chart: '#F59E0B',
  },
  Shortlisted: {
    badge: 'bg-[#06B6D4]/15 text-[#22D3EE] border-[#06B6D4]/30',
    dot: 'bg-[#06B6D4]',
    chart: '#06B6D4',
  },
  'Interview Scheduled': {
    badge: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/30',
    dot: 'bg-[#8B5CF6]',
    chart: '#8B5CF6',
  },
  'Interview Completed': {
    badge: 'bg-[#A855F7]/15 text-[#C084FC] border-[#A855F7]/30',
    dot: 'bg-[#A855F7]',
    chart: '#A855F7',
  },
  Interview: {
    badge: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/30',
    dot: 'bg-[#8B5CF6]',
    chart: '#8B5CF6',
  },
  Selected: {
    badge: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30',
    dot: 'bg-[#22C55E]',
    chart: '#22C55E',
  },
  Rejected: {
    badge: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/30',
    dot: 'bg-[#EF4444]',
    chart: '#EF4444',
  },
  Withdrawn: {
    badge: 'bg-[#6B7280]/20 text-[#9CA3AF] border-[#6B7280]/30',
    dot: 'bg-[#6B7280]',
    chart: '#6B7280',
  },

  // Job & Approval & Account statuses
  draft: {
    badge: 'bg-[#6B7280]/20 text-[#9CA3AF] border-[#6B7280]/30',
    dot: 'bg-[#6B7280]',
    chart: '#6B7280',
  },
  published: {
    badge: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30',
    dot: 'bg-[#22C55E]',
    chart: '#22C55E',
  },
  closed: {
    badge: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/30',
    dot: 'bg-[#EF4444]',
    chart: '#EF4444',
  },
  pending: {
    badge: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/30',
    dot: 'bg-[#F59E0B]',
    chart: '#F59E0B',
  },
  approved: {
    badge: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30',
    dot: 'bg-[#22C55E]',
    chart: '#22C55E',
  },
  verified: {
    badge: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30',
    dot: 'bg-[#22C55E]',
    chart: '#22C55E',
  },
  rejected: {
    badge: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/30',
    dot: 'bg-[#EF4444]',
    chart: '#EF4444',
  },
  active: {
    badge: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30',
    dot: 'bg-[#22C55E]',
    chart: '#22C55E',
  },
  deactivated: {
    badge: 'bg-[#6B7280]/20 text-[#9CA3AF] border-[#6B7280]/30',
    dot: 'bg-[#6B7280]',
    chart: '#6B7280',
  },
  suspended: {
    badge: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/30',
    dot: 'bg-[#EF4444]',
    chart: '#EF4444',
  },
  Scheduled: {
    badge: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/30',
    dot: 'bg-[#8B5CF6]',
    chart: '#8B5CF6',
  },
  Rescheduled: {
    badge: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/30',
    dot: 'bg-[#F59E0B]',
    chart: '#F59E0B',
  },
  Completed: {
    badge: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/30',
    dot: 'bg-[#22C55E]',
    chart: '#22C55E',
  },
  Cancelled: {
    badge: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/30',
    dot: 'bg-[#EF4444]',
    chart: '#EF4444',
  },
};

export const getRoleHomePath = (role) => {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'recruiter') return '/recruiter/dashboard';
  return '/dashboard';
};
