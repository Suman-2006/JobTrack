# JobTrack — Testing Report

All statuses below reflect **actual execution results only**. Nothing has been fabricated.

- **Test Runner (Backend):** `npm --prefix backend test` (`node --test tests/*.test.js` + `supertest`)
- **Test Runner (Frontend):** `npm --prefix frontend test` (`vitest run` + React Testing Library)
- **Production Build:** `npm --prefix frontend run build` (`vite build`)
- **Live Read-Only Checks:** Executed against your connected MongoDB Atlas database and Cloudinary account without modifying or deleting existing user data.

## Automated & Live Test Results

| Test ID | Feature | Test case | Expected result | Actual result | Status |
| ------- | ------- | --------- | --------------- | ------------- | ------ |
| BE-01 | File validation | PNG, JPEG, WebP magic bytes vs spoofed bytes | Valid images pass; fake bytes fail | Passed | Passed |
| BE-02 | File validation | PDF magic bytes (`%PDF-`) vs HTML bytes | Valid PDF passes; HTML fails | Passed | Passed |
| BE-03 | Cloudinary config | Resume upload with missing Cloudinary env keys | Throws `503` listing missing keys | Passed | Passed |
| BE-04 | Resume retrieval | `getSignedResumeUrl` for raw authenticated PDF | Uses `private_download_url`, no `fl_attachment`, no `.pdf.pdf` | Passed | Passed |
| BE-05 | Resume security | Unauthorized user calls `getApplicationResumeUrl` | Returns `403 Forbidden` | Passed | Passed |
| BE-06 | User privacy | `User.toJSON()` output | Strips `password`, reset tokens, private `resume.publicId` | Passed | Passed |
| BE-07 | Schema validation | `Company`, `Job`, `Application`, `Interview` enums & required fields | Valid pass; invalid `workMode` rejected | Passed | Passed |
| BE-08 | API health | `GET /api/health` | `200 OK` with `cloudinaryConfigured` boolean | Passed (also `db: connected`, `cloudinary: true` live) | Passed |
| BE-09 | Registration RBAC | `POST /api/auth/register` with `role: "admin"` | Rejected with `400 Bad Request` | Passed | Passed |
| BE-10 | Duplicate email | `registerUser` with existing email | Returns `409 Conflict` | Passed | Passed |
| BE-11 | Auth middleware | Protected routes called without JWT | All return `401 Unauthorized` | Passed (7 endpoints tested) | Passed |
| BE-12 | Role isolation | Job seeker calls `/api/admin/dashboard` & `/api/recruiter/dashboard` | Returns `403 Forbidden` | Passed | Passed |
| BE-13 | Role isolation | Recruiter calls `/api/admin/companies` | Returns `403 Forbidden` | Passed | Passed |
| BE-14 | Account status | Suspended user calls `/api/auth/me` with valid JWT | Returns `403 Forbidden` | Passed | Passed |
| BE-15 | CSRF protection | Cookie POST without `X-Requested-With` or trusted Origin | Returns `403 Forbidden` | Passed | Passed |
| BE-16 | Duplicate apply | `applyForJob` when application already exists | Returns `409 Conflict` | Passed | Passed |
| BE-17 | Cross-user access | Intruder calls `getApplicationById` | Returns `403 Forbidden` | Passed | Passed |
| BE-18 | Withdraw rule | `withdrawApplication` on `Selected` application | Returns `400 Bad Request` | Passed | Passed |
| FE-01 | Role routing | `getRoleHomePath()` for all 3 roles | `/dashboard`, `/recruiter/dashboard`, `/admin/dashboard` | Passed | Passed |
| FE-02 | Formatters | `formatDate`, `getInitials`, `getSafeExternalUrl` | Formats cleanly; blocks `javascript:` URLs | Passed | Passed |
| FE-03 | StatusBadge | Renders all 8 application statuses | All labels visible | Passed | Passed |
| FE-04 | ApplicationTimeline | Renders stages + real `statusHistory` | Steps and history notes visible | Passed | Passed |
| FE-05 | JobCard | Renders metadata & triggers save callback | Click calls handler once | Passed | Passed |
| FE-06 | Common UI | `StatCard`, `EmptyState`, `ConfirmDialog` | Renders & invokes `onConfirm` | Passed | Passed |
| BUILD-01 | Production build | `npm --prefix frontend run build` | Clean `dist/` bundle | Built cleanly (`2120` modules, `5.09s`) | Passed |
| LIVE-01 | Sample seeder | Run `npm run seed:jobs` twice | Run 1 inserts 4 companies + 10 jobs; Run 2 skips all 10 | Run 1: `4/10/0`; Run 2: `0/0/10` | Passed |
| LIVE-02 | Jobs listing | `GET /api/jobs?limit=20` | `200`, 10 approved jobs | `200`, `total: 10`, `returned: 10` | Passed |
| LIVE-03 | Job search | `GET /api/jobs?search=MERN` | `200`, matching MERN role | `['MERN Stack Developer']` | Passed |
| LIVE-04 | Work mode filter | `GET /api/jobs?workMode=Remote` | `200`, remote roles only | `['AI/ML Intern', 'React Developer']` | Passed |
| LIVE-05 | Job type filter | `GET /api/jobs?employmentType=Internship` | `200`, internship only | `['AI/ML Intern']` | Passed |
| LIVE-06 | Job details | `GET /api/jobs/:id` | `200`, full job + company | `AI/ML Intern` at `NexaGrid Tech (Sample)` | Passed |
| LIVE-07 | Invalid ObjectId | `GET /api/jobs/not-a-valid-object-id` | `400` validation error | `400 Invalid id format` | Passed |
| LIVE-08 | Private PDF fetch | Live retrieval of `Suman_Raju_Koujalagi.pdf` via `fetchPrivateResumeBuffer` | `200`, `application/pdf`, `%PDF-`, matching size | `200`, `70054` bytes, `isValidPDF: true` | Passed |

## Manual Browser Verification Pending

The following interactive end-to-end flows should be executed in your browser before assessment submission:

| Test ID | Feature | Test case | Status |
| ------- | ------- | --------- | ------ |
| MAN-01 | Job Seeker UI | Register → Edit profile → Upload/change/remove profile picture | Not tested |
| MAN-02 | Resume UI | Upload → Preview modal → Download (check filename) → Replace → Delete | Not tested |
| MAN-03 | Application flow | Browse sample jobs → Save job → Apply with resume → Verify duplicate blocked | Not tested |
| MAN-04 | Recruiter flow | Register → Company profile + logo → Post/edit/close job → Review applicant → Download resume → Shortlist/reject → Schedule/reschedule/cancel interview | Not tested |
| MAN-05 | Admin flow | Run `npm run seed:admin` → Log in → Approve/reject company & job → Suspend/reactivate user | Not tested |
| MAN-06 | Forgot password email | Live SMTP email delivery | Blocked by configuration (`EMAIL_USER` / `EMAIL_APP_PASSWORD` empty; dev terminal preview works) |
| MAN-07 | Responsive QA | Test desktop, tablet, and mobile drawer navigation | Not tested |

## Summary

- **Backend Automated Tests:** `18/18` passed (`4/4` suites)
- **Frontend Automated Tests:** `6/6` passed (`1/1` suite)
- **Vite Production Build:** Passed (`0` errors; chunk-size advisory warning for Recharts bundle `879.97 kB` minified / `240.48 kB` gzip)
- **Live Read-Only MongoDB & Cloudinary Checks:** `8/8` passed

## Addendum: Verification Gate & Demo Seeder Test Results

| Test ID | Feature | Test case | Expected result | Actual result | Status |
| ------- | ------- | --------- | --------------- | ------------- | ------ |
| BE-19 | Verification gate | Recruiter accesses unverified application detail / schedules interview | Returns `403 Forbidden` | Both returned `403` | Passed |
| LIVE-09 | Demo seeder | Run `npm run seed:demo` twice | Run 1 creates 1 pending company, 1 pending job, 8 apps, 4 interviews, 3 notifs; Run 2 skips all | Run 1: `1/1/8/4/3`; Run 2: `0/0/0/0/0` (skipped 8 apps, 4 interviews) | Passed |
| LIVE-10 | Company approval gate | `GET /api/jobs?limit=50` | Pending `Cloud DevOps Engineer` excluded | `total: 10`, `Pending job visible?: false` | Passed |
| LIVE-11 | Application verification gate | FinPulse recruiter calls `/api/recruiter/applicants` & `/dashboard` | Shows only 1 verified app; `pendingVerification: 2` count only | `verified shown: 1`, `pendingVerification: 2` | Passed |

Latest totals: Backend `19/19` passed · Frontend `6/6` passed · Vite build passed (`2120` modules, `5.00s`).

## Addendum: Forgot Password & Reset Password Verification

| Test ID | Feature | Test case | Expected result | Actual result | Status |
| ------- | ------- | --------- | --------------- | ------------- | ------ |
| BE-20 | Reset token | `User.createPasswordResetToken()` | Stores SHA-256 hash only; 15-min expiry | Verified hash != raw & TTL ≈ 15 min | Passed |
| BE-21 | SMTP guard | `POST /api/auth/forgot-password` without SMTP env vars | Returns `503`, no fake success or terminal leak | Returned `503` listing missing keys | Passed |
| BE-22 | Token validate | `GET /api/auth/reset-password/:token` valid vs invalid | `200` valid, `400` invalid/expired | Passed | Passed |
| BE-23 | Password reset | `POST /api/auth/reset-password` + reuse attempt | Updates password, clears token fields, reuse returns `400` | Passed | Passed |
| FE-07 | ResetPasswordPage | Validates token, toggles show/hide, enforces password match | Shows eye toggle + mismatch validation | Passed | Passed |
| LIVE-12 | Live SMTP email | Send real email via `POST /api/auth/forgot-password` | Actual inbox delivery | Missing `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` in `backend/.env` | Blocked by configuration |
