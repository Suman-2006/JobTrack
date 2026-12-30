import { Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { portalService } from '../../services/portalService';
import { extractApiError, formatDate } from '../../utils/formatters';

const AdminUsersPage = () => {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await portalService.getAdminUsers({
        search: debouncedSearch || undefined,
        role: role || undefined,
      });
      setUsers(res.data?.users || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load users.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, role, toast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleStatusChange = async (userId, nextStatus) => {
    try {
      await portalService.updateUserStatus(userId, nextStatus);
      toast.success(`User status updated to ${nextStatus}.`);
      loadUsers();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update status.'));
    }
  };

  return (
    <div className="space-y-5">
      <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name or email..."
            className="input-field pl-10"
          />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field sm:w-44">
          <option value="">All Roles</option>
          <option value="jobseeker">Job Seekers</option>
          <option value="recruiter">Recruiters</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading users..." />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#243044] bg-[#111827]/70 text-xs uppercase text-[#9CA3AF]">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Joined</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#243044]/60">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-[#1A2438]/60">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[#F9FAFB]">{u.name}</p>
                    <p className="text-xs text-[#9CA3AF]">{u.email}</p>
                  </td>
                  <td className="px-5 py-4 capitalize text-xs text-[#C4B5FD]">{u.role}</td>
                  <td className="px-5 py-4"><StatusBadge status={u.accountStatus} /></td>
                  <td className="px-5 py-4 text-xs text-[#9CA3AF]">{formatDate(u.createdAt)}</td>
                  <td className="px-5 py-4 text-right">
                    {u.role !== 'admin' ? (
                      <select
                        value={u.accountStatus}
                        onChange={(e) => handleStatusChange(u._id, e.target.value)}
                        className="rounded-lg border border-[#243044] bg-[#0B0F19] px-2.5 py-1 text-xs text-[#F9FAFB]"
                      >
                        <option value="active">Active</option>
                        <option value="deactivated">Deactivated</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    ) : (
                      <span className="text-xs text-[#6B7280]">Protected</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminUsersPage;
