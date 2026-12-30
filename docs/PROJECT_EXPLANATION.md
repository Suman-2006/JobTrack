# JobTrack — Beginner-Friendly Project Explanation & Interview Guide

Use this guide to understand and confidently explain every part of **JobTrack** during your Frigga Cloud technical interview.

---

## 1. What Problem Does JobTrack Solve?
Students and job seekers often apply to dozens of roles using spreadsheets or notes, losing track of statuses, resumes sent, and interview links. At the same time, recruiters need a structured way to post jobs, review applicant resumes safely, and schedule interviews. **JobTrack** connects both sides — plus an **Admin** moderation panel — in one platform.

## 2. Why MERN Stack?
- **JavaScript everywhere:** One language across frontend (`React`), backend (`Node.js` + `Express`), and database queries (`Mongoose`).
- **Flexible document model:** Job requirements, skills arrays, education/experience lists, and `statusHistory[]` timelines fit MongoDB naturally.
- **Fast UI updates:** React + Vite gives instant component reuse and smooth role-based dashboards.

## 3. How React Talks to Express
All API requests go through one configured Axios client: [frontend/src/services/api.js](../frontend/src/services/api.js).
```js
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true, // sends the HttpOnly JWT cookie automatically
  headers: { 'X-Requested-With': 'JobTrack' }, // CSRF protection header
});
```
UI components never call `axios` directly — they call small service modules (`authService.js`, `jobService.js`, `applicationService.js`, `portalService.js`).

## 4. How Express Talks to MongoDB
[backend/config/db.js](../backend/config/db.js) connects once at server startup using `MONGO_URI` from `backend/.env`. Every collection has a Mongoose schema in `backend/models/` defining required fields, enums, relationships (`ObjectId` refs), and indexes.

## 5. How JWT Authentication Works
1. On **Login** or **Register**, `backend/controllers/authController.js` hashes/verifies the password with `bcryptjs`.
2. `backend/utils/generateToken.js` signs a JWT containing `{ id: user._id }` and places it in an **`HttpOnly` cookie** (`jobtrack_token`). Because it is `HttpOnly`, browser JavaScript (and XSS attacks) cannot read or steal it from `localStorage`.
3. On every protected request, `protect` in [backend/middleware/authMiddleware.js](../backend/middleware/authMiddleware.js):
   - Reads the cookie (or `Authorization: Bearer` header for Postman).
   - Verifies the CSRF header/origin on `POST`/`PUT`/`DELETE`.
   - Verifies the JWT signature and expiry.
   - Loads the user from MongoDB and rejects `suspended` / `deactivated` accounts with `403`.

## 6. How Role-Based Authorization (RBAC) Works
We never trust the frontend to enforce permissions. Every backend route declares allowed roles explicitly:
```js
router.use(protect, authorizeRoles('admin')); // backend/routes/adminRoutes.js
```
On the frontend, `<ProtectedRoute allowedRoles={['recruiter']} />` improves UX by redirecting users to their own dashboard, while the backend enforces the real security check (`403 Forbidden`).

## 7. How a Recruiter Creates a Job
1. Recruiter saves a Company Profile (`PUT /api/companies/me`) — starts with `approvalStatus: 'pending'`.
2. Admin approves the company (`PUT /api/admin/companies/:id/approve`).
3. Recruiter posts a job (`POST /api/jobs` from `JobFormPage.jsx`) — starts `pending`.
4. Admin approves the job (`PUT /api/admin/jobs/:id/approve`).
5. Only jobs where **both** the company and job are `approved` and `status === 'published'` show up in public `GET /api/jobs`.

## 8. How a Job Seeker Applies
1. Opens a job on `JobDetailsPage.jsx`, clicks **Apply Now**, picks a PDF resume, writes an optional cover letter, and submits.
2. `applyForJob()` in [backend/controllers/applicationController.js](../backend/controllers/applicationController.js):
   - Checks the job is open and before its deadline.
   - Prevents duplicates via an application lookup **and** a MongoDB unique index `{ jobId: 1, applicantId: 1 }`.
   - Saves a snapshot of the selected resume metadata and starts `statusHistory` with `Applied`.
   - Creates notifications for both the job seeker and the recruiter.

## 9. How Private Resumes Are Uploaded, Previewed & Downloaded
This is a great talking point for your interview!
1. **Upload:** Multer checks MIME type, `.pdf` extension, ≤ 5 MB size, and **PDF magic bytes** (`%PDF-`) so someone cannot rename an `.exe` or `.html` to `.pdf`. Cloudinary stores it with `resource_type: 'raw'` and `type: 'authenticated'` so direct public URLs are blocked.
2. **Preview & Download:** Instead of sending a Cloudinary URL or API key to the browser, the frontend requests `GET /api/users/resume/:resumeId/url?stream=true` (or `/api/applications/:id/resume?stream=true`) with `responseType: 'blob'`.
3. The backend checks ownership (or verifies the recruiter owns the job being applied to), fetches the bytes server-side via Cloudinary's `private_download_url()`, checks `%PDF-` bytes, and streams `application/pdf` with the exact original filename.
4. On the frontend, `ResumePreviewModal.jsx` renders the Blob inside an `<iframe>` (with **Open in New Tab** and **Download** buttons), so popup blockers cannot break preview.

## 10. How Interviews & Notifications Work
- When a recruiter schedules an interview (`POST /api/interviews`), the backend automatically appends `Interview Scheduled` to the application's `statusHistory[]` and inserts a `Notification` document for the candidate.
- Rescheduling, completing, or cancelling an interview updates the timeline and notifies the candidate.
- Both roles view their schedules on `InterviewsPage.jsx` in their local timezone.

## 11. How Errors Are Handled
All controllers forward unexpected errors to [backend/middleware/errorMiddleware.js](../backend/middleware/errorMiddleware.js), which converts Mongoose `CastError` (`400`), duplicate key `11000` (`409`), `ValidationError` (`400`), JWT errors (`401`), and malformed JSON (`400`) into clean `{ success: false, message }` responses — without leaking stack traces in production.

## 12. 3-Minute Interview Demo Script
1. **Landing Page** → Briefly explain the problem and 3-role architecture.
2. **Job Seeker Login** → Show Dashboard KPIs & charts → Open **Find Jobs** (search `"MERN"`, filter `"Remote"`) → Open a sample job → Show **Profile & Resume Preview Modal** (explain private authenticated Cloudinary streaming!).
3. **Apply & Track** → Apply to a role → Show duplicate protection → Show **My Applications** 8-stage timeline.
4. **Recruiter Login** → Show Dashboard → **Applicants** → Download applicant resume → Update status to **Shortlisted** → Schedule an **Online Interview**.
5. **Admin Login** → Show platform analytics → Company/Job approval queue → User status management.
6. **Security Proof** → Show that logging out clears the HttpOnly cookie and blocks protected routes, and mention `18/18` backend tests + `6/6` frontend tests.

---

## Addendum: Password Recovery Flow (All 3 Roles)
- Job Seekers, Recruiters, and Admins can all click **Forgot password?** on `/login` or **Forgot current password? Send reset link** inside `/settings` to open `/forgot-password`.
- The backend hashes a 32-byte random token with SHA-256 (15-minute TTL), emails the link through Nodemailer SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, `FRONTEND_URL`), and **returns `503` if SMTP is not configured** (no fake success or console fallback).
- `/reset-password/:token` verifies the token via `GET /api/auth/reset-password/:token`, provides show/hide password toggles, hashes the new password using the existing `bcryptjs` pre-save hook, and invalidates the token immediately.
