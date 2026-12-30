# JobTrack — Technical Project Documentation

## 1. Introduction
**JobTrack** is a full-stack MERN Job Portal and Application Tracking System developed for the **Software Developer Intern** technical assessment at **Frigga Cloud**.

## 2. Problem Statement
Job seekers applying to multiple companies rely on scattered spreadsheets and emails, causing missed interview dates, lost job links, and zero visibility into application stages. Small hiring teams similarly need a structured workflow to publish jobs, review resumes securely, shortlist candidates, and schedule interviews.

## 3. Objectives
- Centralize job discovery, applications, resumes, interviews, and notifications in one platform.
- Enforce three distinct roles (**Job Seeker**, **Recruiter / Company**, **Admin**) with server-side RBAC.
- Protect sensitive user data and private PDF resumes from unauthorized access.
- Provide clean, maintainable MVC backend code and reusable React frontend components.

## 4. Proposed Solution
A web-based recruitment portal backed by MongoDB Atlas and Cloudinary, offering real-time pipeline dashboards, timestamped application tracking timelines, an interview calendar, and admin moderation workflows.

## 5. Scope
Included: authentication (with forgot/reset/change password), role-separated dashboards, Cloudinary avatar/logo/resume storage, job CRUD and search/filter, duplicate-safe applications, 8-stage timeline tracking, interview scheduling/calendar, MongoDB-backed notifications, admin approvals, and sample data seeding.

Excluded: real-time chat, payment processing, automated resume parsing/AI ranking, and OAuth social logins.

## 6. Functional Requirements
- **Job Seeker:** register, login/logout, manage profile + photo + PDF resumes, search/filter/save jobs, apply with selected resume, track timeline, withdraw applications, view interviews and notifications.
- **Recruiter:** register, manage company profile + logo, create/edit/publish/close/delete jobs, filter applicants, download submitted resumes securely, update statuses/feedback/private notes, schedule/reschedule/complete/cancel interviews.
- **Admin:** login via seeded account, view platform metrics, activate/deactivate/suspend users, approve/reject companies and jobs, monitor applications.

## 7. Non-Functional Requirements
- **Security:** bcrypt password hashing, HttpOnly JWT cookies, CSRF protection, Helmet headers, rate limiting, strict ownership checks, magic-byte file validation, private authenticated resume storage.
- **Usability:** Responsive dark-theme SaaS layout, loading/empty/error states, inline validation, toast notifications.
- **Maintainability:** Clear MVC separation, reusable React components, centralized error handler, automated tests.

## 8. Technology Stack
- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router DOM v6, Axios, Recharts, Lucide React, Vitest + React Testing Library.
- **Backend:** Node.js, Express.js, Mongoose ODM, MongoDB Atlas, JWT, `bcryptjs`, `express-validator`, Multer, Cloudinary SDK, Nodemailer, `node:test` + Supertest.

## 9. System Architecture
```mermaid
flowchart LR
    U[Browser: React + Vite + Tailwind] -->|Axios + HttpOnly Cookie + CSRF Header| E[Express REST API]
    E --> M[Helmet / CORS / Rate Limit / Auth & RBAC Middleware]
    M --> C[MVC Controllers]
    C --> DB[(MongoDB Atlas via Mongoose)]
    C --> CL[(Cloudinary Private Resumes & Images)]
    C --> EM[Nodemailer / Dev Console Preview]
```

## 10. Database Design
```mermaid
erDiagram
    USER ||--o| COMPANY : "manages (recruiter)"
    COMPANY ||--o{ JOB : "publishes"
    JOB ||--o{ APPLICATION : "receives"
    USER ||--o{ APPLICATION : "submits (jobseeker)"
    USER ||--o{ SAVED_JOB : "bookmarks"
    JOB ||--o{ SAVED_JOB : "bookmarked in"
    APPLICATION ||--o{ INTERVIEW : "schedules"
    USER ||--o{ NOTIFICATION : "receives"
```

7 collections: `users`, `companies`, `jobs`, `applications` (unique `{ jobId, applicantId }`), `savedjobs` (unique `{ userId, jobId }`), `interviews`, `notifications`.

## 11. Core Workflows

### Authentication Workflow
1. User submits credentials → validated by `express-validator`.
2. Password hashed (`register`) or verified (`login`) with `bcryptjs`.
3. Server signs JWT containing user ID and sets an `HttpOnly` cookie (`SameSite=Lax` in dev, `SameSite=None; Secure` in prod).
4. Protected routes verify JWT, confirm `accountStatus === 'active'`, check role (`authorizeRoles`), and verify resource ownership.

### Resume Management Workflow
1. User selects PDF (≤ 5 MB) → validated client-side and server-side (MIME type, `.pdf` extension, `%PDF-` magic bytes).
2. Uploaded to Cloudinary with `resource_type: 'raw'` and `type: 'authenticated'` so direct public access is denied.
3. Metadata (`fileName`, `publicId`, `size`, `isDefault`) saved in MongoDB; `publicId` is stripped from generic JSON responses.
4. Preview & Download call `GET /api/users/resume/:resumeId/url?stream=true` (or `/api/applications/:id/resume?stream=true`). The backend authorizes the caller, fetches bytes via Cloudinary `private_download_url()`, checks `%PDF-` bytes, and streams `application/pdf` to the browser.

### Job Posting & Approval Workflow
Recruiter creates company profile (starts `pending`) → Admin approves company → Recruiter creates/publishes job (starts `pending`) → Admin approves job → Job becomes publicly searchable in `GET /api/jobs`.

### Job Application & Interview Workflow
Job Seeker applies with selected resume → Duplicate check prevents re-applying → Recruiter notified → Recruiter updates status/feedback/private notes → Candidate timeline updates with timestamp and notification → Recruiter schedules interview (`Online` or `Offline`) → Candidate sees meeting link/instructions on Calendar & Tracker.

## 12. Security & Validation
- Passwords never returned (`select: false` + `toJSON`).
- Public registration rejects `role: 'admin'`.
- `recruiterNotes` marked `select: false` and removed for applicants.
- All IDs checked with `isMongoId()`.
- Regex search inputs escaped (`escapeRegex`) to prevent ReDoS.
- URLs sanitized (`getSafeExternalUrl`) to block `javascript:` links.

## 13. Testing Methodology & Actual Results
See [docs/TESTING_REPORT.md](./TESTING_REPORT.md):
- `18/18` backend automated tests passing.
- `6/6` frontend component/utility tests passing.
- Production Vite build passing (`0` errors).
- `8/8` live read-only MongoDB/Cloudinary checks passing (including real private PDF retrieval of `70054` bytes).

## 14. Known Limitations & Future Enhancements
- **Limitations:** Forgot-password SMTP requires configuring `EMAIL_USER` & `EMAIL_APP_PASSWORD`; live browser E2E checks across all 3 roles should be run manually; Vite emits a bundle-size advisory warning for the Recharts chunk; no real-time WebSockets (notifications poll every 45 seconds).
- **Future Enhancements:** Code splitting (`React.lazy`), Socket.IO real-time notifications, `.ics` calendar invites, CSV/PDF export for recruiters & admins, resume text search/parsing, and Playwright E2E suite.

## 15. Conclusion
JobTrack delivers a complete, secure, maintainable MERN stack recruitment portal satisfying the Frigga Cloud technical assessment scope, with verified backend logic, live Atlas/Cloudinary integration, clean documentation, and clear remaining manual submission steps (screenshots, Code0 log, public GitHub push).

---

## Addendum: Two-Stage Admin Approval & Verification Gate

1. **Company Approval Gate → Job Seeker Visibility:** Jobs appear in `GET /api/jobs` and accept applications only when `company.approvalStatus === 'approved'`, `job.approvalStatus === 'approved'`, and `job.status === 'published'`.
2. **Application Verification Gate → Recruiter Visibility:** Newly submitted applications default to `verificationStatus: 'pending'`. Recruiters receive only an aggregate count (`pendingVerification`) and cannot view applicant details, resumes, update status, or schedule interviews (`403 Forbidden`) until an Admin clicks **Verify** in `/admin/applications`. Once verified, both the candidate and recruiter are notified.

## Demo Data Seeding (`npm run seed:demo`)

`backend/seeders/seedDemoData.js` adds idempotent demo data without altering `seedJobs.js` or `seedAdmin.js`:
- 1 pending company (`BrightSpark Labs (Sample - Pending)`) + 1 pending job (`Cloud DevOps Engineer`).
- 2 sample job seekers (`demo.seeker@jobtrack.local`, `demo.seeker2@jobtrack.local`).
- 8 applications (6 `verified`, 2 `pending` verification) across `Applied`, `Shortlisted`, `Interview Scheduled`, `Interview Completed`, `Selected`, and `Rejected`.
- 4 interviews (`Scheduled` Online, `Rescheduled` Online, `Scheduled` Offline, `Completed` Online with feedback).
- 3 sample unread notifications.

---

## Addendum: Password Recovery Database & SMTP Workflow

### Database Fields (`User` Model)
- `resetPasswordToken` (`String`, `select: false`): Stores only the **SHA-256 hash** of the 32-byte random token (never the raw token).
- `resetPasswordExpire` (`Date`, `select: false`): Expiration timestamp set to **15 minutes** from creation.
- Both fields are cleared (`undefined`) immediately after a successful password reset or if SMTP delivery fails.

### Workflow & SMTP Configuration
1. From `/login` or `/settings` (all 3 roles), clicking **Forgot password?** / **Forgot current password? Send reset link** opens `/forgot-password`.
2. Submitting a registered email calls `POST /api/auth/forgot-password`. If any of `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, or `EMAIL_FROM` is missing in `backend/.env`, the API returns `503` honestly (no terminal fallback, no fake success).
3. Nodemailer sends the HTML/plain-text email containing `${FRONTEND_URL}/reset-password/<rawToken>`.
4. Opening the email link calls `GET /api/auth/reset-password/:token` to verify validity before showing the form (with show/hide password toggles and validation).
5. Submitting calls `POST /api/auth/reset-password`, hashes the new password via the existing `User` pre-save `bcryptjs` hook, and invalidates the token.
