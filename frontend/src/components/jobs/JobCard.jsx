import {
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  MapPin,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate } from '../../utils/formatters';
import CompanyLogo from '../common/CompanyLogo';

const JobCard = ({ job, onToggleSave, showSaveButton = true }) => {
  const company = job.company || job.companyId || {};
  const isDeadlinePassed =
    job.deadline && new Date(job.deadline) < new Date();

  return (
    <div className="card-surface flex h-full flex-col justify-between p-5 transition-colors duration-150 hover:border-[#8B5CF6]/50">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <CompanyLogo name={company.name} logoUrl={company.logo?.url} />
            <div className="min-w-0">
              <Link
                to={`/jobs/${job._id}`}
                className="block truncate text-base font-semibold text-[#F9FAFB] hover:text-[#A78BFA] transition-colors"
              >
                {job.title}
              </Link>
              <p className="truncate text-sm text-[#9CA3AF]">
                {company.name || 'Company'}
              </p>
            </div>
          </div>

          {showSaveButton && onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(job)}
              aria-label={job.isSaved ? 'Remove saved job' : 'Save job'}
              title={job.isSaved ? 'Saved' : 'Save job'}
              className={`rounded-lg border p-2 transition-colors cursor-pointer ${
                job.isSaved
                  ? 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#A78BFA]'
                  : 'border-[#243044] bg-[#0B0F19] text-[#9CA3AF] hover:text-[#F9FAFB]'
              }`}
            >
              {job.isSaved ? (
                <BookmarkCheck className="h-4 w-4" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Tags */}
        <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
          <span className="rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-2.5 py-0.5 text-[#93C5FD]">
            {job.employmentType}
          </span>
          <span className="rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-2.5 py-0.5 text-[#C4B5FD]">
            {job.workMode}
          </span>
          <span className="rounded-full border border-[#243044] bg-[#0B0F19] px-2.5 py-0.5 text-[#D1D5DB]">
            {job.experienceLevel || job.experienceRequired}
          </span>
        </div>

        {/* Metadata */}
        <div className="mt-4 grid grid-cols-1 gap-1.5 text-xs text-[#9CA3AF] sm:grid-cols-2">
          <span className="flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#3B82F6]" />
            {job.location}
          </span>
          <span className="flex items-center gap-1.5 truncate">
            <DollarSign className="h-3.5 w-3.5 shrink-0 text-[#22C55E]" />
            {job.salaryRange || 'Not disclosed'}
          </span>
          <span className="flex items-center gap-1.5 truncate">
            <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />
            {job.experienceRequired || '0-1 years'}
          </span>
          <span className="flex items-center gap-1.5 truncate">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
            Posted {formatDate(job.createdAt)}
          </span>
        </div>

        {job.skills && job.skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {job.skills.slice(0, 4).map((skill) => (
              <span
                key={skill}
                className="rounded-md bg-[#0B0F19] px-2 py-0.5 text-[11px] text-[#9CA3AF]"
              >
                {skill}
              </span>
            ))}
            {job.skills.length > 4 && (
              <span className="text-[11px] text-[#6B7280]">
                +{job.skills.length - 4}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#243044]/70 pt-3.5">
        <div className="text-xs text-[#9CA3AF]">
          {job.deadline ? (
            <span
              className={`inline-flex items-center gap-1 ${
                isDeadlinePassed ? 'text-[#F87171]' : ''
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              {isDeadlinePassed
                ? 'Closed'
                : `Due ${formatDate(job.deadline)}`}
            </span>
          ) : (
            <span>Open until filled</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {job.hasApplied && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#22C55E]/15 px-2 py-0.5 text-[11px] font-medium text-[#4ADE80]">
              <CheckCircle2 className="h-3 w-3" />
              Applied
            </span>
          )}
          <Link
            to={`/jobs/${job._id}`}
            className="rounded-lg bg-[#8B5CF6] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#7C3AED]"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
};

export default JobCard;
