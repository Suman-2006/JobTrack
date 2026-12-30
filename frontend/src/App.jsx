import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { ToastProvider } from './context/ToastContext';

// Public & Auth Pages
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ResetPasswordPage from './pages/ResetPasswordPage';

// Job Seeker Pages
import DashboardPage from './pages/DashboardPage';
import ApplicationTrackerPage from './pages/jobseeker/ApplicationTrackerPage';
import FindJobsPage from './pages/jobseeker/FindJobsPage';
import JobDetailsPage from './pages/jobseeker/JobDetailsPage';
import MyApplicationsPage from './pages/jobseeker/MyApplicationsPage';
import SavedJobsPage from './pages/jobseeker/SavedJobsPage';
import ProfilePage from './pages/ProfilePage';

// Recruiter Pages
import CompanyProfilePage from './pages/recruiter/CompanyProfilePage';
import JobFormPage from './pages/recruiter/JobFormPage';
import RecruiterApplicantsPage from './pages/recruiter/RecruiterApplicantsPage';
import RecruiterDashboardPage from './pages/recruiter/RecruiterDashboardPage';
import RecruiterJobsPage from './pages/recruiter/RecruiterJobsPage';

// Admin Pages
import AdminApplicationsPage from './pages/admin/AdminApplicationsPage';
import AdminCompaniesPage from './pages/admin/AdminCompaniesPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminJobsPage from './pages/admin/AdminJobsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';

// Shared Authenticated Pages
import InterviewsPage from './pages/shared/InterviewsPage';
import NotificationsPage from './pages/shared/NotificationsPage';
import SettingsPage from './pages/shared/SettingsPage';

const withLayout = (element, allowedRoles = null) => (
  <ProtectedRoute allowedRoles={allowedRoles}>
    <DashboardLayout>{element}</DashboardLayout>
  </ProtectedRoute>
);

const App = () => {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <NotificationProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

              {/* Publicly browsable jobs (with dashboard chrome when signed in) */}
              <Route path="/jobs" element={withLayout(<FindJobsPage />, ['jobseeker', 'recruiter', 'admin'])} />
              <Route path="/jobs/:id" element={withLayout(<JobDetailsPage />, ['jobseeker', 'recruiter', 'admin'])} />

              {/* Job Seeker Routes */}
              <Route path="/dashboard" element={withLayout(<DashboardPage />, ['jobseeker'])} />
              <Route path="/saved-jobs" element={withLayout(<SavedJobsPage />, ['jobseeker'])} />
              <Route path="/my-applications" element={withLayout(<MyApplicationsPage />, ['jobseeker'])} />
              <Route path="/my-applications/:id" element={withLayout(<ApplicationTrackerPage />, ['jobseeker'])} />
              <Route path="/interviews" element={withLayout(<InterviewsPage />, ['jobseeker'])} />
              <Route path="/profile" element={withLayout(<ProfilePage />, ['jobseeker'])} />

              {/* Recruiter Routes */}
              <Route path="/recruiter/dashboard" element={withLayout(<RecruiterDashboardPage />, ['recruiter'])} />
              <Route path="/recruiter/company" element={withLayout(<CompanyProfilePage />, ['recruiter'])} />
              <Route path="/recruiter/jobs" element={withLayout(<RecruiterJobsPage />, ['recruiter'])} />
              <Route path="/recruiter/jobs/new" element={withLayout(<JobFormPage />, ['recruiter'])} />
              <Route path="/recruiter/jobs/:id/edit" element={withLayout(<JobFormPage />, ['recruiter'])} />
              <Route path="/recruiter/applicants" element={withLayout(<RecruiterApplicantsPage />, ['recruiter'])} />
              <Route path="/recruiter/interviews" element={withLayout(<InterviewsPage />, ['recruiter'])} />

              {/* Admin Routes */}
              <Route path="/admin/dashboard" element={withLayout(<AdminDashboardPage />, ['admin'])} />
              <Route path="/admin/users" element={withLayout(<AdminUsersPage />, ['admin'])} />
              <Route path="/admin/companies" element={withLayout(<AdminCompaniesPage />, ['admin'])} />
              <Route path="/admin/jobs" element={withLayout(<AdminJobsPage />, ['admin'])} />
              <Route path="/admin/applications" element={withLayout(<AdminApplicationsPage />, ['admin'])} />

              {/* Shared Authenticated Routes */}
              <Route path="/notifications" element={withLayout(<NotificationsPage />)} />
              <Route path="/settings" element={withLayout(<SettingsPage />)} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </NotificationProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
