import {
  Briefcase,
  Building2,
  CalendarClock,
  FileCheck2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import StatCard from '../../components/dashboard/StatCard';
import { portalService } from '../../services/portalService';
import { extractApiError, formatDate } from '../../utils/formatters';

const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await portalService.getAdminDashboard();
      setData(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Could not load admin dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingSpinner label="Loading platform overview..." />;
  if (error) {
    return (
      <div className="card-surface p-8 text-center">
        <p className="text-sm text-[#FCA5A5]">{error}</p>
        <button type="button" onClick={load} className="btn-secondary mt-4">Try Again</button>
      </div>
    );
  }

  const s = data?.summary || {};
  const trend = data?.monthlyTrend || [];

  return (
    <div className="space-y-6">
      {(s.pendingCompanies > 0 || s.pendingJobs > 0 || s.pendingApplications > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-4">
          <p className="text-sm text-[#FDE68A]">
            Pending review: <strong>{s.pendingCompanies || 0}</strong> companies,{' '}
            <strong>{s.pendingJobs || 0}</strong> job postings, and{' '}
            <strong>{s.pendingApplications || 0}</strong> applications awaiting verification.
          </p>
          <div className="flex flex-wrap gap-2">
            {s.pendingCompanies > 0 && (
              <Link to="/admin/companies" className="btn-secondary text-xs">
                Review Companies
              </Link>
            )}
            {s.pendingJobs > 0 && (
              <Link to="/admin/jobs" className="btn-secondary text-xs">
                Moderate Jobs
              </Link>
            )}
            {s.pendingApplications > 0 && (
              <Link to="/admin/applications" className="btn-primary text-xs">
                Verify Applications
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard title="Job Seekers" value={s.totalUsers || 0} icon={Users} accent="blue" />
        <StatCard title="Recruiters" value={s.totalRecruiters || 0} icon={ShieldCheck} accent="violet" />
        <StatCard title="Companies" value={s.totalCompanies || 0} subtitle={`${s.pendingCompanies || 0} pending`} icon={Building2} accent="amber" />
        <StatCard title="Jobs" value={s.totalJobs || 0} subtitle={`${s.activeJobs || 0} active`} icon={Briefcase} accent="green" />
        <StatCard title="Applications" value={s.totalApplications || 0} icon={FileCheck2} accent="violet" />
        <StatCard title="Interviews" value={s.totalInterviews || 0} icon={CalendarClock} accent="blue" />
      </div>

      <div className="card-surface p-6">
        <h3 className="mb-4 text-base font-semibold text-[#F9FAFB]">
          6-Month Platform Activity
        </h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trend} margin={{ top: 5, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#243044" vertical={false} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#9CA3AF', fontSize: 12 }} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#9CA3AF', fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#0B0F19', border: '1px solid #243044', borderRadius: 8 }} />
              <Legend />
              <Bar dataKey="users" name="New Accounts" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="applications" name="Applications" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card-surface p-5">
        <h3 className="mb-4 text-base font-semibold text-[#F9FAFB]">Recently Registered Accounts</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#243044] text-xs uppercase text-[#9CA3AF]">
              <tr>
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#243044]/60">
              {(data?.recentUsers || []).map((u) => (
                <tr key={u._id}>
                  <td className="py-3 pr-4 font-medium text-[#F9FAFB]">{u.name}</td>
                  <td className="py-3 pr-4 text-xs text-[#9CA3AF]">{u.email}</td>
                  <td className="py-3 pr-4 capitalize text-xs text-[#C4B5FD]">{u.role}</td>
                  <td className="py-3 pr-4"><StatusBadge status={u.accountStatus} /></td>
                  <td className="py-3 text-xs text-[#9CA3AF]">{formatDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
