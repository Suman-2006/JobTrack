import { KeyRound, Loader2, LogOut, Mail, Save, Shield } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/authService';
import { extractApiError, formatDate } from '../../utils/formatters';

const SettingsPage = () => {
  const { user, updateUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [savingName, setSavingName] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveName = async (event) => {
    event.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      toast.error('Please enter a valid full name.');
      return;
    }
    setSavingName(true);
    try {
      const response = await authService.updateProfile({ name: name.trim() });
      updateUser(response.data.user);
      toast.success('Account name updated.');
    } catch (error) {
      toast.error(extractApiError(error, 'Could not update name.'));
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      setPasswordError('Please fill out all password fields.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await authService.changePassword(passwordForm);
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      toast.success('Password changed successfully.');
    } catch (error) {
      setPasswordError(extractApiError(error, 'Could not change password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="card-surface p-6">
        <div className="mb-4 flex items-center gap-2.5 border-b border-[#243044] pb-4">
          <Shield className="h-5 w-5 text-[#8B5CF6]" />
          <div>
            <h2 className="text-base font-semibold text-[#F9FAFB]">
              Account Information
            </h2>
            <p className="text-xs text-[#9CA3AF]">
              Role: <span className="capitalize text-[#C4B5FD]">{user?.role}</span> · Joined {formatDate(user?.createdAt)}
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveName} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-name" className="mb-1.5 block text-sm font-medium text-[#F9FAFB]">
              Full Name
            </label>
            <input
              id="settings-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="settings-email" className="mb-1.5 block text-sm font-medium text-[#F9FAFB]">
              Email
            </label>
            <input
              id="settings-email"
              value={user?.email || ''}
              disabled
              className="input-field"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button type="submit" disabled={savingName} className="btn-primary">
              {savingName ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Name
            </button>
          </div>
        </form>
      </div>

      <div id="password" className="card-surface p-6">
        <div className="mb-4 flex items-center gap-2.5 border-b border-[#243044] pb-4">
          <KeyRound className="h-5 w-5 text-[#3B82F6]" />
          <div>
            <h2 className="text-base font-semibold text-[#F9FAFB]">
              Change Password
            </h2>
            <p className="text-xs text-[#9CA3AF]">
              Verify your current password to set a new strong password
            </p>
          </div>
        </div>

        {passwordError && (
          <div className="mb-4 rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/10 px-3.5 py-2.5 text-sm text-[#FCA5A5]">
            {passwordError}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label htmlFor="curr-pw" className="mb-1.5 block text-sm font-medium text-[#F9FAFB]">
              Current Password
            </label>
            <input
              id="curr-pw"
              type="password"
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-pw" className="mb-1.5 block text-sm font-medium text-[#F9FAFB]">
                New Password
              </label>
              <input
                id="new-pw"
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="confirm-pw" className="mb-1.5 block text-sm font-medium text-[#F9FAFB]">
                Confirm New Password
              </label>
              <input
                id="confirm-pw"
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Link to="/forgot-password" className="btn-secondary text-xs">
              <Mail className="h-3.5 w-3.5" />
              Forgot current password? Send reset link
            </Link>
            <button type="submit" disabled={savingPassword} className="btn-primary">
              {savingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              Update Password
            </button>
          </div>
        </form>
      </div>

      <div className="card-surface flex flex-col items-start justify-between gap-4 border-[#EF4444]/30 p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-semibold text-[#F9FAFB]">Sign Out</h3>
          <p className="text-xs text-[#9CA3AF]">
            End your current authenticated session securely on this browser.
          </p>
        </div>
        <button type="button" onClick={handleLogout} className="btn-danger">
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );
};

export default SettingsPage;
