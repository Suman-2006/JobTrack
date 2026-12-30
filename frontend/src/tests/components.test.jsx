import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ResetPasswordPage from '../pages/ResetPasswordPage';
import { authService } from '../services/authService';
import ApplicationTimeline from '../components/applications/ApplicationTimeline';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import StatusBadge from '../components/common/StatusBadge';
import StatCard from '../components/dashboard/StatCard';
import JobCard from '../components/jobs/JobCard';
import { APPLICATION_STATUSES, getRoleHomePath } from '../utils/constants';
import { formatDate, getInitials, getSafeExternalUrl } from '../utils/formatters';

describe('Helpers & Role Routing', () => {
  it('routes all three roles to their correct dashboard path', () => {
    expect(getRoleHomePath('jobseeker')).toBe('/dashboard');
    expect(getRoleHomePath('recruiter')).toBe('/recruiter/dashboard');
    expect(getRoleHomePath('admin')).toBe('/admin/dashboard');
  });

  it('formats dates, initials, and sanitizes URLs', () => {
    expect(formatDate('')).toBe('—');
    expect(formatDate('2026-12-30T00:00:00.000Z')).toContain('2026');
    expect(getInitials('Jane Doe')).toBe('JD');
    expect(getSafeExternalUrl('javascript:alert(1)')).toBe('');
    expect(getSafeExternalUrl('friggacloud.com')).toBe('https://friggacloud.com');
  });
});

describe('JobTrack v2 Components', () => {
  it('StatusBadge renders all 8 application statuses', () => {
    render(
      <div>
        {APPLICATION_STATUSES.map((s) => (
          <StatusBadge key={s} status={s} />
        ))}
      </div>
    );
    APPLICATION_STATUSES.forEach((s) => {
      expect(screen.getByText(s)).toBeInTheDocument();
    });
  });

  it('ApplicationTimeline renders progress steps and actual history log', () => {
    render(
      <ApplicationTimeline
        currentStatus="Shortlisted"
        statusHistory={[
          { status: 'Applied', note: 'Submitted', timestamp: '2026-12-20T10:00:00Z' },
          { status: 'Shortlisted', note: 'Strong MERN portfolio', timestamp: '2026-12-22T12:00:00Z' },
        ]}
      />
    );
    expect(screen.getAllByText('Applied').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Shortlisted').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Strong MERN portfolio')).toBeInTheDocument();
  });

  it('JobCard displays job metadata and triggers save toggle', async () => {
    const user = userEvent.setup();
    const onToggleSave = vi.fn();
    render(
      <MemoryRouter>
        <JobCard
          job={{
            _id: 'job1',
            title: 'MERN Stack Intern',
            location: 'Remote',
            employmentType: 'Internship',
            workMode: 'Remote',
            experienceLevel: 'Fresher',
            salaryRange: '₹25k/mo',
            skills: ['React', 'Node.js'],
            createdAt: '2026-12-20T00:00:00Z',
            company: { name: 'Frigga Cloud' },
            isSaved: false,
            hasApplied: false,
          }}
          onToggleSave={onToggleSave}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('MERN Stack Intern')).toBeInTheDocument();
    expect(screen.getByText('Frigga Cloud')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /save job/i }));
    expect(onToggleSave).toHaveBeenCalledTimes(1);
  });

  it('StatCard, EmptyState, and ConfirmDialog work properly', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <div>
        <StatCard title="Jobs Posted" value={5} />
        <EmptyState title="Nothing here" description="Try again." />
        <ConfirmDialog
          isOpen
          title="Confirm?"
          message="Proceed?"
          confirmText="Yes"
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
      </div>
    );

    expect(screen.getByText('Jobs Posted')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Yes' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('ResetPasswordPage validates token, toggles password visibility, and enforces password match', async () => {
    const spy = vi.spyOn(authService, 'validateResetToken').mockResolvedValueOnce({
      success: true,
      data: { valid: true },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/reset-password/abc123']}>
        <Routes>
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        </Routes>
      </MemoryRouter>
    );

    const pwInput = await screen.findByLabelText('New Password');
    const confirmInput = screen.getByLabelText('Confirm New Password');
    expect(pwInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(pwInput).toHaveAttribute('type', 'text');

    await user.type(pwInput, 'StrongPass1');
    await user.type(confirmInput, 'DifferentPass2');
    await user.click(screen.getByRole('button', { name: /reset password/i }));
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();

    spy.mockRestore();
  });
});
