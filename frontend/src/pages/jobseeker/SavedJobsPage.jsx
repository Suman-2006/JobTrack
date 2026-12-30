import { Bookmark, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import JobCard from '../../components/jobs/JobCard';
import { useToast } from '../../context/ToastContext';
import { jobService } from '../../services/jobService';
import { extractApiError } from '../../utils/formatters';

const SavedJobsPage = () => {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSaved = useCallback(async () => {
    setLoading(true);
    try {
      const response = await jobService.getSavedJobs();
      setItems(response.data?.savedJobs || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load saved jobs.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  const handleRemove = async (job) => {
    try {
      await jobService.removeSavedJob(job._id);
      setItems((prev) => prev.filter((item) => item.job._id !== job._id));
      toast.info('Removed from saved jobs.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to remove saved job.'));
    }
  };

  if (loading) return <LoadingSpinner label="Loading saved jobs..." />;

  return (
    <div className="space-y-5">
      {items.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Bookmark roles while browsing so you can review and apply when ready."
          action={
            <Link to="/jobs" className="btn-primary">
              <Search className="h-4 w-4" />
              Browse Jobs
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <JobCard
              key={item._id}
              job={item.job}
              onToggleSave={handleRemove}
              showSaveButton
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedJobsPage;
