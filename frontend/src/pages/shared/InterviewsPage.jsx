import {
  Calendar as CalendarIcon,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  MapPin,
  Video,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { portalService } from '../../services/portalService';
import { INTERVIEW_STATUSES } from '../../utils/constants';
import {
  extractApiError,
  formatInterviewDate,
  getSafeExternalUrl,
  toDateTimeInputValue,
} from '../../utils/formatters';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const InterviewsPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const isRecruiter = user?.role === 'recruiter';

  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const loadInterviews = useCallback(async () => {
    setLoading(true);
    try {
      const response = await portalService.getMyInterviews(
        filter === 'all' ? {} : { status: filter }
      );
      setInterviews(response.data?.interviews || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load interviews.'));
    } finally {
      setLoading(false);
    }
  }, [filter, toast]);

  useEffect(() => {
    loadInterviews();
  }, [loadInterviews]);

  const byDate = useMemo(() => {
    const map = new Map();
    for (const item of interviews) {
      const d = new Date(item.scheduledAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const list = map.get(key) || [];
      list.push(item);
      map.set(key, list);
    }
    return map;
  }, [interviews]);

  const days = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstIdx = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const now = new Date();
    const cells = Array(firstIdx).fill(null);
    for (let day = 1; day <= totalDays; day += 1) {
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        day,
        key,
        items: byDate.get(key) || [],
        isToday:
          now.getFullYear() === year &&
          now.getMonth() === month &&
          now.getDate() === day,
      });
    }
    return cells;
  }, [currentMonth, byDate]);

  const openEdit = (item) => {
    setEditing(item);
    setEditForm({
      scheduledAt: toDateTimeInputValue(item.scheduledAt),
      durationMinutes: item.durationMinutes || 45,
      mode: item.mode || 'Online',
      locationOrLink: item.locationOrLink || '',
      round: item.round || '',
      instructions: item.instructions || '',
      status: item.status || 'Scheduled',
      feedback: item.feedback || '',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await portalService.updateInterview(editing._id, {
        ...editForm,
        scheduledAt: new Date(editForm.scheduledAt).toISOString(),
      });
      toast.success('Interview updated and candidate notified.');
      setEditing(null);
      loadInterviews();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update interview.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading interview calendar..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['all', ...INTERVIEW_STATUSES].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                filter === s
                  ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#F9FAFB]'
                  : 'border-[#243044] bg-[#151D2E] text-[#9CA3AF]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Month Calendar */}
      <div className="card-surface p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#F9FAFB]">
            <CalendarIcon className="h-4 w-4 text-[#8B5CF6]" />
            {currentMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
          </h3>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() =>
                setCurrentMonth((p) => new Date(p.getFullYear(), p.getMonth() - 1, 1))
              }
              className="rounded-lg border border-[#243044] bg-[#0B0F19] p-1.5 text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setCurrentMonth((p) => new Date(p.getFullYear(), p.getMonth() + 1, 1))
              }
              className="rounded-lg border border-[#243044] bg-[#0B0F19] p-1.5 text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-[#6B7280] sm:gap-2">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-1">{d}</div>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1 sm:gap-2">
          {days.map((cell, idx) =>
            !cell ? (
              <div key={`e-${idx}`} className="min-h-[54px] rounded-lg bg-[#0B0F19]/25 sm:min-h-[80px]" />
            ) : (
              <div
                key={cell.key}
                className={`min-h-[54px] rounded-lg border p-1.5 sm:min-h-[80px] ${
                  cell.isToday
                    ? 'border-[#8B5CF6]/70 bg-[#8B5CF6]/10'
                    : cell.items.length > 0
                    ? 'border-[#3B82F6]/40 bg-[#1A2438]/70'
                    : 'border-[#243044]/60 bg-[#0B0F19]/50'
                }`}
              >
                <span className="text-xs text-[#9CA3AF]">{cell.day}</span>
                <div className="mt-1 space-y-1">
                  {cell.items.slice(0, 2).map((item) => (
                    <div
                      key={item._id}
                      className="truncate rounded bg-[#8B5CF6]/20 px-1 py-0.5 text-[10px] font-medium text-[#DDD6FE]"
                      title={`${item.job?.title} — ${item.round}`}
                    >
                      {isRecruiter ? item.applicant?.name : item.company?.name}
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* List */}
      {interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews scheduled"
          description={
            isRecruiter
              ? 'Open the Applicants page to schedule an interview for any candidate.'
              : 'When recruiters schedule interviews with you, they will appear here with meeting links and instructions.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {interviews.map((item) => {
            const meetingUrl =
              item.mode === 'Online' ? getSafeExternalUrl(item.locationOrLink) : '';
            return (
              <div key={item._id} className="card-surface flex flex-col justify-between p-5 space-y-3">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-base font-semibold text-[#F9FAFB]">{item.round}</h4>
                      <p className="text-xs text-[#A78BFA]">
                        {item.job?.title} · {isRecruiter ? item.applicant?.name : item.company?.name}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>

                  <p className="text-xs text-[#D1D5DB]">
                    {formatInterviewDate(item.scheduledAt)} ({item.durationMinutes} min)
                  </p>

                  <p className="flex items-center gap-1.5 text-xs text-[#9CA3AF]">
                    {item.mode === 'Online' ? <Video className="h-3.5 w-3.5 text-[#3B82F6]" /> : <MapPin className="h-3.5 w-3.5 text-[#F59E0B]" />}
                    {meetingUrl ? (
                      <a href={meetingUrl} target="_blank" rel="noopener noreferrer" className="text-[#A78BFA] hover:underline inline-flex items-center gap-1">
                        Join Meeting <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      item.locationOrLink
                    )}
                  </p>

                  {item.instructions && (
                    <p className="rounded-lg bg-[#0B0F19]/60 p-2.5 text-xs text-[#9CA3AF]">
                      {item.instructions}
                    </p>
                  )}

                  {item.feedback && (
                    <p className="text-xs text-[#4ADE80]">
                      <strong>Feedback:</strong> {item.feedback}
                    </p>
                  )}
                </div>

                {isRecruiter && (
                  <div className="flex justify-end border-t border-[#243044]/60 pt-3">
                    <button type="button" onClick={() => openEdit(item)} className="btn-secondary text-xs py-1.5">
                      Manage / Reschedule
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Recruiter Manage Interview Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#243044] bg-[#151D2E] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#F9FAFB]">Manage Interview</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Date & Time</label>
                  <input type="datetime-local" required value={editForm.scheduledAt} onChange={(e) => setEditForm((p) => ({ ...p, scheduledAt: e.target.value }))} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Status</label>
                  <select value={editForm.status} onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))} className="input-field">
                    {INTERVIEW_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Mode</label>
                  <select value={editForm.mode} onChange={(e) => setEditForm((p) => ({ ...p, mode: e.target.value }))} className="input-field">
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Round</label>
                  <input value={editForm.round} onChange={(e) => setEditForm((p) => ({ ...p, round: e.target.value }))} className="input-field" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Meeting Link / Location</label>
                <input value={editForm.locationOrLink} onChange={(e) => setEditForm((p) => ({ ...p, locationOrLink: e.target.value }))} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Instructions</label>
                <textarea rows={2} value={editForm.instructions} onChange={(e) => setEditForm((p) => ({ ...p, instructions: e.target.value }))} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#F9FAFB]">Post-Interview Feedback</label>
                <textarea rows={2} value={editForm.feedback} onChange={(e) => setEditForm((p) => ({ ...p, feedback: e.target.value }))} className="input-field" />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InterviewsPage;
