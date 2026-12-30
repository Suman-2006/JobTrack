import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import { useNotifications } from '../../context/NotificationContext';

const NotificationsPage = () => {
  const { notifications, unreadCount, markRead, markAllRead } =
    useNotifications();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#F9FAFB]">Notifications</h2>
          <p className="text-sm text-[#9CA3AF]">
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
              : 'All notifications read'}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => markAllRead()}
            className="btn-secondary text-xs"
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Updates about applications, status changes, interviews, and approvals will appear here."
        />
      ) : (
        <div className="card-surface divide-y divide-[#243044]/70 overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`flex items-start justify-between gap-4 p-4 sm:p-5 transition-colors ${
                n.isRead ? '' : 'bg-[#8B5CF6]/6'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#8B5CF6]" />
                  )}
                  <h3 className="text-sm font-semibold text-[#F9FAFB]">
                    {n.title}
                  </h3>
                </div>
                <p className="mt-1 text-sm text-[#9CA3AF]">{n.message}</p>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#6B7280]">
                  <span>{new Date(n.createdAt).toLocaleString()}</span>
                  {n.link && (
                    <Link
                      to={n.link}
                      onClick={() => !n.isRead && markRead(n._id)}
                      className="font-medium text-[#A78BFA] hover:text-[#C4B5FD]"
                    >
                      Open →
                    </Link>
                  )}
                </div>
              </div>

              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markRead(n._id)}
                  className="shrink-0 rounded-lg border border-[#243044] px-2.5 py-1 text-xs font-medium text-[#D1D5DB] hover:bg-[#1F2937] cursor-pointer"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
