import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import JobCard from '../../components/jobs/JobCard';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { jobService } from '../../services/jobService';
import { EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, WORK_MODES } from '../../utils/constants';
import { extractApiError } from '../../utils/formatters';

const FindJobsPage = () => {
  const { user } = useAuth();
  const toast = useToast();

  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 300);
  const debouncedLocation = useDebounce(location, 300);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await jobService.getJobs({
        search: debouncedSearch || undefined,
        location: debouncedLocation || undefined,
        employmentType: employmentType || undefined,
        workMode: workMode || undefined,
        experienceLevel: experienceLevel || undefined,
        minSalary: minSalary || undefined,
        sort,
        page,
        limit: 12,
      });
      setJobs(response.data?.jobs || []);
      setPagination(response.data?.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      setError(extractApiError(err, 'Unable to load jobs.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, debouncedLocation, employmentType, workMode, experienceLevel, minSalary, sort, page]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, debouncedLocation, employmentType, workMode, experienceLevel, minSalary, sort]);

  const handleToggleSave = async (job) => {
    if (!user || user.role !== 'jobseeker') {
      toast.info('Please log in as a Job Seeker to save jobs.');
      return;
    }
    try {
      if (job.isSaved) {
        await jobService.removeSavedJob(job._id);
        setJobs((prev) =>
          prev.map((j) => (j._id === job._id ? { ...j, isSaved: false } : j))
        );
        toast.info('Removed from saved jobs.');
      } else {
        await jobService.saveJob(job._id);
        setJobs((prev) =>
          prev.map((j) => (j._id === job._id ? { ...j, isSaved: true } : j))
        );
        toast.success('Job saved!');
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update saved job.'));
    }
  };

  const resetFilters = () => {
    setSearch('');
    setLocation('');
    setEmploymentType('');
    setWorkMode('');
    setExperienceLevel('');
    setMinSalary('');
    setSort('newest');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="card-surface p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search job title, company, or skills (e.g., React, Node)..."
              className="input-field pl-10"
            />
          </div>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g., Remote, Bengaluru)"
            className="input-field"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value)} className="input-field">
            <option value="">All Job Types</option>
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <select value={workMode} onChange={(e) => setWorkMode(e.target.value)} className="input-field">
            <option value="">All Work Modes</option>
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)} className="input-field">
            <option value="">All Levels</option>
            {EXPERIENCE_LEVELS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>

          <input
            type="number"
            min="0"
            value={minSalary}
            onChange={(e) => setMinSalary(e.target.value)}
            placeholder="Min salary"
            className="input-field"
          />

          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field">
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="relevant">Most Popular</option>
            <option value="salary_high">Highest Salary</option>
            <option value="deadline">Deadline Soon</option>
          </select>

          <button type="button" onClick={resetFilters} className="btn-secondary">
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>

      {!loading && !error && (
        <p className="text-xs text-[#9CA3AF]">
          {pagination.total} approved job{pagination.total === 1 ? '' : 's'} found
        </p>
      )}

      {loading ? (
        <LoadingSpinner label="Searching jobs..." />
      ) : error ? (
        <div className="card-surface p-8 text-center">
          <p className="text-sm text-[#FCA5A5]">{error}</p>
          <button type="button" onClick={loadJobs} className="btn-secondary mt-4">
            Try Again
          </button>
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching jobs found"
          description="Try broadening your search keywords or clearing filters. Only admin-approved published jobs appear here."
          action={
            <button type="button" onClick={resetFilters} className="btn-secondary">
              Clear Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {jobs.map((job) => (
              <JobCard
                key={job._id}
                job={job}
                onToggleSave={handleToggleSave}
                showSaveButton={user?.role === 'jobseeker'}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-[#9CA3AF]">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default FindJobsPage;
