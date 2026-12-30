import {
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getRoleHomePath } from '../../utils/constants';
import BrandLogo from '../common/BrandLogo';

const ROLE_NAV = {
  jobseeker: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/jobs', label: 'Find Jobs', icon: Search },
    { to: '/saved-jobs', label: 'Saved Jobs', icon: Bookmark },
    { to: '/my-applications', label: 'My Applications', icon: ClipboardList },
    { to: '/interviews', label: 'Interviews', icon: Calendar },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/profile', label: 'My Profile & Resumes', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings },
  ],
  recruiter: [
    { to: '/recruiter/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/recruiter/company', label: 'Company Profile', icon: Building2 },
    { to: '/recruiter/jobs', label: 'Manage Jobs', icon: Briefcase },
    { to: '/recruiter/jobs/new', label: 'Post a Job', icon: PlusCircle },
    { to: '/recruiter/applicants', label: 'Applicants', icon: Users },
    { to: '/recruiter/interviews', label: 'Interviews', icon: Calendar },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/settings', label: 'Account Settings', icon: Settings },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/companies', label: 'Companies', icon: Building2 },
    { to: '/admin/jobs', label: 'Job Moderation', icon: ShieldCheck },
    { to: '/admin/applications', label: 'Applications', icon: FileCheck2 },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/settings', label: 'Account Settings', icon: Settings },
  ],
};

const ROLE_BADGE = {
  jobseeker: 'Job Seeker',
  recruiter: 'Recruiter',
  admin: 'Admin',
};

const Sidebar = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLogout,
}) => {
  const { user } = useAuth();
  const role = user?.role || 'jobseeker';
  const navItems = ROLE_NAV[role] || ROLE_NAV.jobseeker;
  const homePath = getRoleHomePath(role);

  const renderNavLinks = (isMobile = false) => (
    <nav
      className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4"
      aria-label="Sidebar navigation"
    >
      {navItems.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/recruiter/jobs' || to === '/jobs'}
          onClick={() => isMobile && onCloseMobile()}
          title={!isMobile && collapsed ? label : undefined}
          className={({ isActive }) =>
            `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
              isActive
                ? 'bg-[#8B5CF6]/15 text-[#F9FAFB] ring-1 ring-[#8B5CF6]/30'
                : 'text-[#9CA3AF] hover:bg-[#1F2937]/70 hover:text-[#F9FAFB]'
            } ${!isMobile && collapsed ? 'justify-center px-2' : ''}`
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={`h-5 w-5 shrink-0 transition-colors ${
                  isActive
                    ? 'text-[#8B5CF6]'
                    : 'text-[#9CA3AF] group-hover:text-[#F9FAFB]'
                }`}
              />
              {(isMobile || !collapsed) && (
                <span className="truncate">{label}</span>
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden shrink-0 flex-col border-r border-[#243044]/80 bg-[#111827] transition-[width] duration-200 lg:flex ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div
          className={`flex h-16 items-center border-b border-[#243044]/80 px-4 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <NavLink to={homePath} className="focus:outline-none">
            <BrandLogo collapsed={collapsed} />
          </NavLink>
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="rounded-lg p-1.5 text-[#9CA3AF] transition-colors hover:bg-[#1F2937] hover:text-[#F9FAFB] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {!collapsed && (
          <div className="px-4 pt-3">
            <span className="inline-flex rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#C4B5FD]">
              {ROLE_BADGE[role]}
            </span>
          </div>
        )}

        {renderNavLinks(false)}

        <div className="border-t border-[#243044]/80 p-3">
          {collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="mb-1 flex w-full items-center justify-center rounded-lg px-2 py-2.5 text-[#9CA3AF] transition-colors hover:bg-[#1F2937] hover:text-[#F9FAFB] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            title={collapsed ? 'Logout' : undefined}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#F87171] transition-colors hover:bg-[#EF4444]/15 cursor-pointer ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative flex h-full w-68 max-w-[82vw] flex-col border-r border-[#243044] bg-[#111827] shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-[#243044]/80 px-4">
              <NavLink to={homePath} onClick={onCloseMobile}>
                <BrandLogo />
              </NavLink>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#9CA3AF] transition-colors hover:bg-[#1F2937] hover:text-[#F9FAFB] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-4 pt-3">
              <span className="inline-flex rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#C4B5FD]">
                {ROLE_BADGE[role]}
              </span>
            </div>

            {renderNavLinks(true)}

            <div className="border-t border-[#243044]/80 p-3">
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onLogout();
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#F87171] transition-colors hover:bg-[#EF4444]/15 cursor-pointer"
              >
                <LogOut className="h-5 w-5 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
