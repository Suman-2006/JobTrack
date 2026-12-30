import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const getPageMeta = (pathname) => {
  if (pathname === '/dashboard') {
    return { title: 'Dashboard', subtitle: 'Your job search progress and upcoming interviews' };
  }
  if (pathname === '/jobs') {
    return { title: 'Find Jobs', subtitle: 'Discover approved roles matching your skills' };
  }
  if (pathname.startsWith('/jobs/')) {
    return { title: 'Job Details', subtitle: 'Review role requirements and apply with your resume' };
  }
  if (pathname === '/saved-jobs') {
    return { title: 'Saved Jobs', subtitle: 'Bookmarks ready for your next application' };
  }
  if (pathname === '/my-applications') {
    return { title: 'My Applications', subtitle: 'Track statuses, timelines, and feedback' };
  }
  if (pathname.startsWith('/my-applications/')) {
    return { title: 'Application Tracker', subtitle: 'Live recruitment timeline and interview updates' };
  }
  if (pathname === '/interviews' || pathname === '/recruiter/interviews') {
    return { title: 'Interview Calendar', subtitle: 'Manage upcoming, completed, and rescheduled rounds' };
  }
  if (pathname === '/profile') {
    return { title: 'My Profile & Resumes', subtitle: 'Manage your photo, details, skills, and PDF resumes' };
  }
  if (pathname === '/notifications') {
    return { title: 'Notifications', subtitle: 'Updates on applications, interviews, and approvals' };
  }
  if (pathname === '/settings') {
    return { title: 'Account Settings', subtitle: 'Account details and password security' };
  }
  if (pathname === '/recruiter/dashboard') {
    return { title: 'Recruiter Dashboard', subtitle: 'Hiring metrics, active jobs, and applicant funnel' };
  }
  if (pathname === '/recruiter/company') {
    return { title: 'Company Profile', subtitle: 'Branding and verification details shown to candidates' };
  }
  if (pathname === '/recruiter/jobs') {
    return { title: 'Manage Jobs', subtitle: 'Draft, publish, edit, close, and monitor vacancies' };
  }
  if (pathname === '/recruiter/jobs/new') {
    return { title: 'Post a Job', subtitle: 'Publish a new vacancy for job seekers' };
  }
  if (pathname.startsWith('/recruiter/jobs/') && pathname.endsWith('/edit')) {
    return { title: 'Edit Job Posting', subtitle: 'Update vacancy requirements and status' };
  }
  if (pathname === '/recruiter/applicants') {
    return { title: 'Applicant Management', subtitle: 'Review resumes, shortlist candidates, and schedule interviews' };
  }
  if (pathname === '/admin/dashboard') {
    return { title: 'Admin Dashboard', subtitle: 'Platform-wide analytics and pending approvals' };
  }
  if (pathname === '/admin/users') {
    return { title: 'User Management', subtitle: 'Inspect and moderate user accounts' };
  }
  if (pathname === '/admin/companies') {
    return { title: 'Recruiters & Companies', subtitle: 'Approve, reject, or review company profiles' };
  }
  if (pathname === '/admin/jobs') {
    return { title: 'Job Moderation', subtitle: 'Approve, reject, close, or remove job postings' };
  }
  if (pathname === '/admin/applications') {
    return { title: 'Platform Applications', subtitle: 'Monitor all submitted applications' };
  }
  return { title: 'JobTrack', subtitle: '' };
};

const DashboardLayout = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const { title, subtitle } = getPageMeta(location.pathname);

  const handleLogout = async () => {
    await logout();
    toast.success('You have been logged out securely.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-[#0B0F19] text-[#F9FAFB]">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          title={title}
          subtitle={subtitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLogout={handleLogout}
        />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
