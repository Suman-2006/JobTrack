import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Filter,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../utils/constants';

const FEATURES = [
  {
    icon: Briefcase,
    title: 'Centralized Tracking',
    description:
      'Keep every company, role, salary range, website link, and personal note organized in one clean workspace.',
    accent: 'text-[#A78BFA] bg-[#8B5CF6]/15 border-[#8B5CF6]/25',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics',
    description:
      'Monitor your pipeline with live status distributions and monthly submission charts powered by your actual data.',
    accent: 'text-[#60A5FA] bg-[#3B82F6]/15 border-[#3B82F6]/25',
  },
  {
    icon: CalendarClock,
    title: 'Interview Schedule',
    description:
      'Never miss a technical screen or final round with an organized calendar of upcoming and past interviews.',
    accent: 'text-[#4ADE80] bg-[#22C55E]/15 border-[#22C55E]/25',
  },
  {
    icon: Filter,
    title: 'Fast Search & Filters',
    description:
      'Instant search by company or role, filter across all six statuses, and sort applications by date or name.',
    accent: 'text-[#FBBF24] bg-[#F59E0B]/15 border-[#F59E0B]/25',
  },
  {
    icon: ShieldCheck,
    title: 'Private & Secure',
    description:
      'Every account is protected with bcrypt password hashing, HttpOnly JWT cookies, and strict user data isolation.',
    accent: 'text-[#60A5FA] bg-[#3B82F6]/15 border-[#3B82F6]/25',
  },
  {
    icon: Target,
    title: 'Clear Stage Pipeline',
    description:
      'Track each opportunity cleanly from Applied through Under Review, Interview, Selected, Rejected, or Withdrawn.',
    accent: 'text-[#A78BFA] bg-[#8B5CF6]/15 border-[#8B5CF6]/25',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Create your account',
    description:
      'Sign up in seconds with your email. Your personal workspace is strictly private and scoped to you.',
  },
  {
    number: '02',
    title: 'Log every application',
    description:
      'Capture the role, location, employment type, salary range, notes, and any scheduled interview dates.',
  },
  {
    number: '03',
    title: 'Track and optimize',
    description:
      'Update statuses as you hear back, prepare for upcoming interviews, and spot trends in your dashboard.',
  },
];

const BENEFITS = [
  'Eliminate scattered spreadsheets and forgotten follow-ups.',
  'Always know which stage each company is in at a glance.',
  'Keep interview prep notes attached directly to each role.',
  'Works smoothly on desktop, tablet, and mobile browsers.',
];

const LandingPage = () => {
  const { isAuthenticated, user } = useAuth();
  const dashboardPath = getRoleHomePath(user?.role);

  return (
    <div className="min-h-screen bg-[#0B0F19] text-[#F9FAFB]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#243044]/80 bg-[#0B0F19]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="JobTrack Home">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#9CA3AF] md:flex">
            <a href="#features" className="transition-colors hover:text-[#F9FAFB]">
              Features
            </a>
            <a
              href="#how-it-works"
              className="transition-colors hover:text-[#F9FAFB]"
            >
              How It Works
            </a>
            <a href="#benefits" className="transition-colors hover:text-[#F9FAFB]">
              Benefits
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to={dashboardPath} className="btn-primary">
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-[#D1D5DB] transition-colors hover:text-[#F9FAFB]"
                >
                  Login
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#243044]/60">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(139,92,246,0.14),transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3.5 py-1.5 text-xs font-medium text-[#C4B5FD]">
              <Sparkles className="h-3.5 w-3.5" />
              Built for focused, stress-free job hunting
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-[#F9FAFB] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1]">
              Take Control of Your Job Search.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#9CA3AF] sm:text-lg">
              Stop losing track of roles in messy spreadsheets. JobTrack puts
              every application, status update, interview date, and search
              metric in one calm, professional workspace.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <Link
                to={isAuthenticated ? dashboardPath : '/register'}
                className="btn-primary w-full px-6 py-3 text-sm sm:w-auto"
              >
                {isAuthenticated ? 'Open Dashboard' : 'Get Started Free'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="btn-secondary w-full px-6 py-3 text-sm sm:w-auto"
                >
                  Login to Account
                </Link>
              )}
            </div>
          </div>

          {/* Clean product layout preview card */}
          <div className="mx-auto mt-14 max-w-4xl rounded-2xl border border-[#243044] bg-[#111827]/80 p-3 shadow-2xl sm:p-4">
            <div className="flex items-center gap-1.5 border-b border-[#243044]/70 px-2 pb-3">
              <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]/70" />
              <span className="ml-3 text-xs text-[#6B7280]">
                JobTrack Dashboard Overview
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-4">
              {[
                { label: 'Total Tracked', desc: 'All stages', color: 'border-[#8B5CF6]/40 text-[#A78BFA]' },
                { label: 'Applied', desc: 'Waiting reply', color: 'border-[#3B82F6]/40 text-[#60A5FA]' },
                { label: 'Interviews', desc: 'Scheduled', color: 'border-[#8B5CF6]/40 text-[#C4B5FD]' },
                { label: 'Offers', desc: 'Selected roles', color: 'border-[#22C55E]/40 text-[#4ADE80]' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-[#243044] bg-[#151D2E] p-4"
                >
                  <p className="text-xs font-medium text-[#9CA3AF]">
                    {item.label}
                  </p>
                  <p className={`mt-2 text-sm font-semibold ${item.color.split(' ')[1]}`}>
                    {item.desc}
                  </p>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#0B0F19]">
                    <div
                      className={`h-full rounded-full border-t-4 ${item.color.split(' ')[0]} w-2/3 opacity-70`}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-xs text-[#6B7280]">
              Live metrics and charts populate directly from your MongoDB records once you sign in.
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8B5CF6]">
            Features
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#F9FAFB]">
            Everything you need to stay organized
          </h2>
          <p className="mt-3 text-sm text-[#9CA3AF] sm:text-base">
            Thoughtfully built tools for students, graduates, and experienced
            engineers managing active job pipelines.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description, accent }) => (
            <div
              key={title}
              className="card-surface p-6 transition-colors duration-150 hover:border-[#334155]"
            >
              <div
                className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border ${accent}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-[#F9FAFB]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
                {description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-y border-[#243044]/60 bg-[#111827]/40"
      >
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#3B82F6]">
              Workflow
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#F9FAFB]">
              How JobTrack works
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.number} className="card-surface p-6">
                <span className="text-xs font-bold tracking-widest text-[#8B5CF6]">
                  STEP {step.number}
                </span>
                <h3 className="mt-2 text-lg font-semibold text-[#F9FAFB]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section
        id="benefits"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="card-surface grid grid-cols-1 gap-8 p-8 lg:grid-cols-2 lg:items-center lg:p-12">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#22C55E]">
              Why JobTrack
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#F9FAFB]">
              Spend more time preparing, less time searching spreadsheets
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#9CA3AF]">
              A disciplined tracking workflow helps you follow up on time, spot
              which roles gain traction, and walk into every interview ready.
            </p>
            <div className="mt-6">
              <Link
                to={isAuthenticated ? dashboardPath : '/register'}
                className="btn-primary"
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Start Tracking Today'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <ul className="space-y-4">
            {BENEFITS.map((benefit) => (
              <li
                key={benefit}
                className="flex items-start gap-3 rounded-lg border border-[#243044]/70 bg-[#0B0F19]/60 p-4"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" />
                <span className="text-sm text-[#E5E7EB]">{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#243044]/80 bg-[#111827]/50">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo size="sm" />
          <p className="text-xs text-[#9CA3AF]">
            &copy; {new Date().getFullYear()} JobTrack &mdash; Job Application
            Management System.
          </p>
          <div className="flex items-center gap-5 text-xs text-[#9CA3AF]">
            <Link to="/login" className="hover:text-[#F9FAFB]">
              Login
            </Link>
            <Link to="/register" className="hover:text-[#F9FAFB]">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
