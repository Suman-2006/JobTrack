import {
  Bell,
  ChevronDown,
  KeyRound,
  LogOut,
  Menu,
  Settings,
  User,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { getInitials } from '../../utils/formatters';

const Navbar = ({ title, subtitle, onOpenMobileMenu, onLogout }) => {
  const { user } = useAuth();
  const { notifications, unreadCount, markRead, markAllRead } =
    useNotifications();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const profileLink =
    user?.role === 'jobseeker'
      ? '/profile'
      : user?.role === 'recruiter'
      ? '/recruiter/company'
      : '/settings';

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#243044]/80 bg-[#0B0F19]/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg border border-[#243044] bg-[#151D2E] p-2 text-[#9CA3AF] transition-colors hover:text-[#F9FAFB] lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-[#F9FAFB] sm:text-lg">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden truncate text-xs text-[#9CA3AF] sm:block">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Notifications Bell */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#243044] bg-[#151D2E] text-[#9CA3AF] transition-colors hover:text-[#F9FAFB] cursor-pointer"
          >
            <Bell className="h-4.5 w-4.5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#8B5CF6] px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-[#243044] bg-[#151D2E] shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#243044] px-4 py-3">
                <span className="text-sm font-semibold text-[#F9FAFB]">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllRead()}
                    className="text-xs font-medium text-[#A78BFA] hover:text-[#C4B5FD] cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-[#243044]/60">
                {notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-[#9CA3AF]">
                    You&apos;re all caught up!
                  </p>
                ) : (
                  notifications.slice(0, 6).map((n) => (
                    <Link
                      key={n._id}
                      to={n.link || '/notifications'}
                      onClick={() => {
                        if (!n.isRead) markRead(n._id);
                        setNotifOpen(false);
                      }}
                      className={`block px-4 py-3 transition-colors hover:bg-[#1A2438] ${
                        n.isRead ? 'opacity-70' : 'bg-[#8B5CF6]/5'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-[#F9FAFB]">
                          {n.title}
                        </p>
                        {!n.isRead && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#8B5CF6]" />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#9CA3AF] line-clamp-2">
                        {n.message}
                      </p>
                      <p className="mt-1 text-[10px] text-[#6B7280]">
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </Link>
                  ))
                )}
              </div>

              <Link
                to="/notifications"
                onClick={() => setNotifOpen(false)}
                className="block border-t border-[#243044] px-4 py-2.5 text-center text-xs font-medium text-[#A78BFA] hover:text-[#C4B5FD]"
              >
                View all notifications
              </Link>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 rounded-lg border border-[#243044]/80 bg-[#151D2E] px-2 py-1.5 transition-colors hover:border-[#334155] cursor-pointer"
          >
            {user?.profilePicture?.url ? (
              <img
                src={user.profilePicture.url}
                alt={user.name}
                className="h-7 w-7 rounded-md object-cover"
              />
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#8B5CF6]/20 text-xs font-semibold text-[#A78BFA]">
                {getInitials(user?.name)}
              </div>
            )}
            <span className="hidden max-w-[130px] truncate text-sm font-medium text-[#F9FAFB] md:block">
              {user?.name || 'Account'}
            </span>
            <ChevronDown className="hidden h-4 w-4 text-[#9CA3AF] md:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#243044] bg-[#151D2E] p-1.5 shadow-2xl">
              <div className="border-b border-[#243044] px-3 py-2.5">
                <p className="truncate text-sm font-semibold text-[#F9FAFB]">
                  {user?.name}
                </p>
                <p className="truncate text-xs text-[#9CA3AF]">{user?.email}</p>
              </div>
              <div className="py-1">
                <Link
                  to={profileLink}
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#D1D5DB] hover:bg-[#1F2937] hover:text-[#F9FAFB]"
                >
                  <User className="h-4 w-4 text-[#9CA3AF]" />
                  My Profile
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#D1D5DB] hover:bg-[#1F2937] hover:text-[#F9FAFB]"
                >
                  <Settings className="h-4 w-4 text-[#9CA3AF]" />
                  Settings
                </Link>
                <Link
                  to="/settings#password"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#D1D5DB] hover:bg-[#1F2937] hover:text-[#F9FAFB]"
                >
                  <KeyRound className="h-4 w-4 text-[#9CA3AF]" />
                  Change Password
                </Link>
              </div>
              <div className="border-t border-[#243044] pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#F87171] hover:bg-[#EF4444]/15 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
