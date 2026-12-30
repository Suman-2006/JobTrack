# JobTrack — REST API Documentation

- **Base URL:** `http://localhost:5000/api`
- **Response Envelope:**
  - Success: `{ "success": true, "message": "...", "data": { ... } }`
  - Error: `{ "success": false, "message": "...", "errors": [...] }`
- **Authentication:** `HttpOnly` JWT cookie (`jobtrack_token`). Also accepts `Authorization: Bearer <token>` for API testing tools.
- **CSRF Header:** Cookie-authenticated state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) require `X-Requested-With: JobTrack` or a trusted `Origin` matching `CLIENT_URL`.

---

## System

| Method | Endpoint | Purpose | Auth | Role |
| ------ | -------- | ------- | ---- | ---- |
| `GET` | `/api/health` | Check API, MongoDB connection state, and Cloudinary config flag | No | Public |

---

## Authentication (`/api/auth`)

| Method | Endpoint | Purpose | Auth | Role | Body / Notes |
| ------ | -------- | ------- | ---- | ---- | ------------ |
| `POST` | `/api/auth/register` | Register a Job Seeker or Recruiter | No | Public | `{ name, email, password, confirmPassword?, role: "jobseeker"\|"recruiter" }`. `admin` rejected (`400`). Sets HttpOnly cookie (`201`). Duplicate email returns `409`. |
| `POST` | `/api/auth/login` | Log in and set JWT cookie | No | Public | `{ email, password }`. Suspended/deactivated accounts return `403`. Invalid credentials return `401`. |
| `POST` | `/api/auth/logout` | Clear auth cookie | No | Public | Clears `jobtrack_token` cookie (`200`). |
| `GET` | `/api/auth/me` | Fetch current authenticated user (+ company for recruiters) | Yes | Any | Returns `401` if unauthenticated, `403` if suspended. |
| `POST` | `/api/auth/forgot-password` | Generate 1-hour SHA-256 hashed reset token | No | Public | `{ email }`. Neutral `200` response prevents email enumeration. Logs link to terminal when SMTP is unconfigured in dev. |
| `POST` | `/api/auth/reset-password` | Reset password with token | No | Public | `{ token, password, confirmPassword? }`. Expired/invalid token returns `400`. |

---

## Users & Private File Uploads (`/api/users`)

All routes require authentication (`protect`).

| Method | Endpoint | Purpose | Request Details |
| ------ | -------- | ------- | --------------- |
| `GET` | `/api/users/profile` | Get own profile | Returns sanitized `user` JSON (no password or resume `publicId`) |
| `PUT` | `/api/users/profile` | Update profile fields | `name`, `phone`, `location`, `headline`, `careerObjective`, `linkedinUrl`, `githubUrl`, `skills[]`, `certifications[]`, `education[]`, `experience[]` |
| `PUT` | `/api/users/change-password` | Change password | `{ currentPassword, newPassword, confirmPassword? }` |
| `POST` | `/api/users/profile-picture` | Upload/replace profile picture | `multipart/form-data`, field **`image`**, JPEG/PNG/WebP ≤ 2 MB |
| `DELETE` | `/api/users/profile-picture` | Remove profile picture | Clears DB ref and deletes Cloudinary asset |
| `POST` | `/api/users/resume` | Upload private PDF resume | `multipart/form-data`, field **`resume`**, PDF ≤ 5 MB, max 5 resumes |
| `PUT` | `/api/users/resume/:resumeId` | Replace an existing PDF resume | `multipart/form-data`, field **`resume`**, PDF ≤ 5 MB |
| `PUT` | `/api/users/resume/:resumeId/default` | Set default resume | Marks selected resume `isDefault: true` |
| `GET` | `/api/users/resume/:resumeId/url` | Preview or download own resume | Query: `stream=true` (streams verified PDF bytes with `Content-Type: application/pdf`), `download=true` (sets `attachment; filename="<original>"`) |
| `DELETE` | `/api/users/resume/:resumeId` | Delete a resume | Removes DB entry and cleans up Cloudinary asset (`DELETE /api/users/resume` also deletes default/first) |

---

## Companies (`/api/companies`)

| Method | Endpoint | Purpose | Auth | Role |
| ------ | -------- | ------- | ---- | ---- |
| `GET` | `/api/companies/me` | Fetch own company profile | Yes | `recruiter` |
| `PUT` | `/api/companies/me` | Create or update company profile | Yes | `recruiter` |
| `POST` | `/api/companies` | Alias to create/update company profile | Yes | `recruiter` |
| `POST` | `/api/companies/me/logo` | Upload company logo (`multipart/form-data`, field **`logo`**, ≤ 2 MB) | Yes | `recruiter` |
| `GET` | `/api/companies/:id` | Public view of an approved company | No | Public |

---

## Jobs (`/api/jobs`)

| Method | Endpoint | Purpose | Auth | Role |
| ------ | -------- | ------- | ---- | ---- |
| `GET` | `/api/jobs` | Browse approved & published jobs | Optional | Public |
| `GET` | `/api/jobs/:id` | Job details (public if approved+published; owner recruiter/admin can preview drafts) | Optional | Public |
| `POST` | `/api/jobs` | Create draft or published job (`approvalStatus` starts `pending`) | Yes | `recruiter` |
| `PUT` | `/api/jobs/:id` | Edit/close/reopen own job (or any job for admin) | Yes | `recruiter`, `admin` |
| `DELETE` | `/api/jobs/:id` | Delete own job (or any job for admin) | Yes | `recruiter`, `admin` |

`GET /api/jobs` query params: `search`, `location`, `skills`, `employmentType`, `workMode`, `experienceLevel`, `minSalary`, `maxSalary`, `sort` (`newest` \| `oldest` \| `relevant` \| `salary_high` \| `deadline`), `page`, `limit`.

---

## Saved Jobs (`/api/saved-jobs`)

All routes require `jobseeker` role.

| Method | Endpoint | Purpose |
| ------ | -------- | ------- |
| `GET` | `/api/saved-jobs` | List saved jobs with `hasApplied` status |
| `POST` | `/api/saved-jobs/:jobId` | Save an approved published job |
| `DELETE` | `/api/saved-jobs/:jobId` | Remove a saved job |

---

## Applications (`/api/applications`)

| Method | Endpoint | Purpose | Auth | Role |
| ------ | -------- | ------- | ---- | ---- |
| `POST` | `/api/applications` | Submit application (`{ jobId, applicantName, applicantEmail, applicantPhone?, resumeId?, coverLetter?, answers? }`). Duplicate returns `409`. | Yes | `jobseeker` |
| `GET` | `/api/applications/my-applications` | Own applications (`?tab=all\|active\|interview\|selected\|rejected`) | Yes | `jobseeker` |
| `GET` | `/api/applications/stats/dashboard` | Job seeker dashboard KPIs, status distribution, 6-month trend, recent apps & upcoming interviews | Yes | `jobseeker` |
| `GET` | `/api/applications/job/:jobId` | Applicants for a specific job | Yes | `recruiter` (owner), `admin` |
| `GET` | `/api/applications/:id` | Application details & timeline (`recruiterNotes` stripped for applicants) | Yes | Applicant, owning recruiter, `admin` |
| `GET` | `/api/applications/:id/resume` | Private resume access (`?stream=true&download=true`) | Yes | Applicant, owning recruiter, `admin` |
| `PUT` | `/api/applications/:id/withdraw` | Withdraw application (allowed before final outcomes) | Yes | `jobseeker` (owner) |

---

## Recruiter Portal (`/api/recruiter`)

All routes require `recruiter` role and scope strictly to `req.user._id`.

| Method | Endpoint | Purpose |
| ------ | -------- | ------- |
| `GET` | `/api/recruiter/dashboard` | Company status, job/applicant counts, charts, recent applicants, upcoming interviews |
| `GET` | `/api/recruiter/jobs` | Own job postings (`?status=&approvalStatus=`) |
| `GET` | `/api/recruiter/applicants` | All applicants across own jobs (`?jobId=&status=&search=`) |
| `PUT` | `/api/recruiter/applications/:id/status` | Update status, `recruiterFeedback`, private `recruiterNotes`, append `statusHistory[]`, notify candidate |

---

## Interviews (`/api/interviews`)

| Method | Endpoint | Purpose | Role |
| ------ | -------- | ------- | ---- |
| `GET` | `/api/interviews/my-interviews` | Own interviews (`?status=`) | `jobseeker`, `recruiter` |
| `POST` | `/api/interviews` | Schedule interview, push timeline to `Interview Scheduled`, notify candidate | `recruiter` |
| `PUT` | `/api/interviews/:id` | Reschedule, complete, cancel, or add feedback (syncs timeline & notifies candidate) | `recruiter` (owner) |
| `DELETE` | `/api/interviews/:id` | Cancel and delete interview | `recruiter` (owner), `admin` |

---

## Notifications (`/api/notifications`)

| Method | Endpoint | Purpose | Role |
| ------ | -------- | ------- | ---- |
| `GET` | `/api/notifications` | Latest 50 notifications + `unreadCount` | Any authenticated |
| `PUT` | `/api/notifications/:id/read` | Mark single notification read | Owner |
| `PUT` | `/api/notifications/read-all` | Mark all unread notifications read | Owner |

---

## Admin Portal (`/api/admin`)

All routes require `admin` role verified server-side.

| Method | Endpoint | Purpose |
| ------ | -------- | ------- |
| `GET` | `/api/admin/dashboard` | Platform KPIs, 6-month signup/application chart, recent accounts |
| `GET` | `/api/admin/users` | Search/filter all users (`?search=&role=&accountStatus=`) |
| `PUT` | `/api/admin/users/:id/status` | Set `active` / `deactivated` / `suspended` (prevents self-modification) |
| `GET` | `/api/admin/recruiters` | List recruiters with associated company profiles |
| `GET` | `/api/admin/companies` | List companies (`?approvalStatus=`) |
| `PUT` | `/api/admin/companies/:id/approve` | Approve/reject company (`{ approvalStatus, rejectionReason? }`), notify recruiter |
| `GET` | `/api/admin/jobs` | List all jobs (`?approvalStatus=&status=&search=`) |
| `PUT` | `/api/admin/jobs/:id/approve` | Approve/reject job posting, notify recruiter |
| `GET` | `/api/admin/applications` | Monitor latest 200 applications across the platform |

---

## Addendum: Application Verification Gate & Demo Seeder

| Method | Endpoint | Purpose | Auth | Role |
| ------ | -------- | ------- | ---- | ---- |
| `PUT` | `/api/admin/applications/:id/verify` | Verify or reject a user application before exposing details/resumes to recruiters (`{ verificationStatus: "verified"\|"rejected"\|"pending", verificationNote? }`) | Yes | `admin` |

`GET /api/admin/applications` also accepts `?verificationStatus=pending|verified|rejected`.
Recruiter endpoints (`GET /api/recruiter/applicants`, `GET /api/recruiter/dashboard`, `PUT /api/recruiter/applications/:id/status`, `GET /api/applications/:id`, `GET /api/applications/:id/resume`, `POST /api/interviews`) enforce `verificationStatus === 'verified'` for recruiters.

---

## Addendum: Forgot Password & Reset Password (SMTP, 15-Minute Single-Use Token)

| Method | Endpoint | Purpose | Auth | Role | Body / Notes |
| ------ | -------- | ------- | ---- | ---- | ------------ |
| `POST` | `/api/auth/forgot-password` | Generate a cryptographically secure 32-byte token (SHA-256 hashed in DB, 15-min expiry) and email `${FRONTEND_URL}/reset-password/<token>` via SMTP | No | Public | `{ email }`. Returns `503` if SMTP env vars (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`) are missing — never logs tokens or fakes success. Returns neutral `200` for unknown emails. |
| `GET` | `/api/auth/reset-password/:token` | Validate that a reset link token exists and has not expired | No | Public | Returns `200 { valid: true }` or `400` if invalid/expired/used. |
| `POST` | `/api/auth/reset-password` | Update password using bcrypt pre-save hook and invalidate token fields | No | Public | `{ token, password, confirmPassword? }`. Returns `200` on reset, `400` on invalid/expired/reused token or weak password. |
