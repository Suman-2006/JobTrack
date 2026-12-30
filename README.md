# JobTrack — Complete Job Portal & Application Tracking System

**JobTrack** is a full-stack **MERN** web application built for the **Software Developer Intern** technical assessment at **Frigga Cloud**. It connects **Job Seekers**, **Recruiters / Companies**, and **Administrators** inside a secure, dark-themed SaaS platform with real MongoDB persistence, private Cloudinary resume storage, 8-stage application timelines, interview scheduling, and role-based analytics.

---

## Problem Statement

Job seekers applying to dozens of roles rely on messy spreadsheets and emails, making it hard to remember submitted resumes, application stages, and interview links. At the same time, recruiters need a structured way to publish verified vacancies, access applicant resumes securely, shortlist candidates, and communicate interview schedules.

## Proposed Solution

A centralized, three-role recruitment platform backed by **MongoDB Atlas** and **Cloudinary**:
- **Job Seekers** discover approved jobs, upload private PDF resumes, apply with duplicate protection, track timestamped status timelines, and view upcoming interviews and notifications.
- **Recruiters / Companies** build company profiles, publish job vacancies (draft/published/closed), review applicants, download resumes securely, update hiring statuses with public feedback and private notes, and manage Online/Offline interviews.
- **Administrators** moderate users, approve/reject company profiles and job postings, and monitor platform-wide metrics.

---

## Technology Stack

| Layer | Technologies |
| ----- | ------------ |
| **Frontend** | React 18, Vite 6, Tailwind CSS v4, React Router DOM v6, Axios, Recharts, Lucide React |
| **Backend** | Node.js (v22 tested), Express 4 (MVC architecture), MongoDB Atlas, Mongoose 8 |
| **Auth & Security** | JWT in `HttpOnly` cookies, `bcryptjs`, `express-validator`, `helmet`, `cors`, `express-rate-limit`, CSRF header/origin check, RBAC middleware |
| **Storage & Email** | Cloudinary (optimized avatars/logos; **private authenticated** PDF resumes with server-side streaming proxy), Multer (magic-byte checks), Nodemailer (SMTP password recovery) |
| **Testing** | `node:test` + Supertest (backend), Vitest + React Testing Library (frontend), Postman collection |

---

## Project Structure

```text
JobTrack/
├── backend/
│   ├── config/          # db.js, cloudinary.js
│   ├── controllers/     # 10 MVC controllers (auth, user, company, job, savedJob, application, interview, notification, recruiter, admin)
│   ├── middleware/      # authMiddleware.js, errorMiddleware.js, uploadMiddleware.js, validateMiddleware.js
│   ├── models/          # User, Company, Job, Application, SavedJob, Interview, Notification
│   ├── routes/          # 10 Express route modules
│   ├── scripts/         # seedAdmin.js (idempotent admin creation)
│   ├── seeders/         # seedJobs.js (10 idempotent sample Indian job postings)
│   ├── tests/           # api.test.js (18 automated tests)
│   ├── utils/           # generateToken.js, notifications.js, sendEmail.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/  # common/, dashboard/, applications/, jobs/, layout/
│   │   ├── context/     # AuthContext, NotificationContext, ToastContext
│   │   ├── hooks/       # useDebounce.js
│   │   ├── pages/       # auth, jobseeker/, recruiter/, admin/, shared/
│   │   ├── services/    # api.js, authService.js, jobService.js, applicationService.js, portalService.js
│   │   ├── tests/       # components.test.jsx (6 automated tests)
│   │   ├── utils/       # constants.js, formatters.js, resumeHelper.js
│   │   └── App.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── API_DOCUMENTATION.md
│   ├── API_TESTING.md
│   ├── CODE0_USAGE.md
│   ├── FINAL_ASSESSMENT_CHECKLIST.md
│   ├── JobTrack.postman_collection.json
│   ├── PROJECT_AUDIT.md
│   ├── PROJECT_DOCUMENTATION.md
│   ├── PROJECT_EXPLANATION.md
│   └── TESTING_REPORT.md
├── .gitignore
├── package.json
└── README.md
```

---

## Setup & Installation

### Prerequisites
- Node.js 18+ and npm 9+
- A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- A [Cloudinary](https://cloudinary.com/) account (free tier works)

### 1. Install Dependencies
```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment Variables

Copy `backend/.env.example` → `backend/.env` and fill in your credentials:
```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_jwt_secret
CLIENT_URL=http://localhost:5173
NODE_ENV=development

ADMIN_EMAIL=your-admin@example.com
ADMIN_PASSWORD=YourStrongPassword123

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Required for Forgot Password / Reset Password emails via SMTP (Nodemailer)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=
FRONTEND_URL=http://localhost:5173
```

Copy `frontend/.env.example` → `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Seed Initial Admin Account (Idempotent)
```bash
npm run seed:admin
```
*(Admin accounts cannot be created through public registration. Pass `--reset-password` to `node backend/scripts/seedAdmin.js` only if you want to rotate the admin password.)*

### 4. Seed 10 Sample Job Postings (Idempotent)
```bash
npm run seed:jobs
```
Creates 4 clearly labelled `(Sample)` companies and 10 Indian tech job postings (MERN Stack Developer, Java Developer, Python Developer, React Developer, Frontend Developer, Backend Developer, Software Engineer, Full Stack Developer, Data Analyst, AI/ML Intern). Safe to run repeatedly — creates `0` duplicates and does **not** fabricate applications or interviews.

### 5. Run the Application
```bash
# Run backend (:5000) and frontend (:5173) together
npm run dev

# Or run separately
npm run dev:backend
npm run dev:frontend
```

---

## Testing & Build Verification

```bash
npm test                     # Run backend + frontend automated tests
npm --prefix backend test    # Backend tests only (18/18 passed)
npm --prefix frontend test   # Frontend tests only (6/6 passed)
npm run build                # Vite production build (passed, 0 errors)
```

Full test matrix and live verification results are documented in [docs/TESTING_REPORT.md](./docs/TESTING_REPORT.md).

---

## Security & Privacy Highlights

- Passwords hashed with `bcryptjs` (`select: false` + `toJSON` sanitization).
- JWT stored in `HttpOnly` cookie (`SameSite=Lax` in dev, `SameSite=None; Secure` in prod).
- CSRF protection (`X-Requested-With: JobTrack` / trusted `Origin`) on cookie-authenticated mutations.
- Admin self-registration blocked server-side (`400`).
- Private PDF resumes stored in Cloudinary (`resource_type: 'raw'`, `type: 'authenticated'`), streamed through authorized backend routes with `%PDF-` verification — Cloudinary secrets and private URLs never reach the browser.
- Multer checks MIME type, extension, size limits (2 MB images / 5 MB PDFs), and magic bytes.
- `recruiterNotes` are hidden from applicants via `select: false`.

---

## Documentation Index

- [docs/PROJECT_AUDIT.md](./docs/PROJECT_AUDIT.md) — Assessment requirement audit & cleanup actions
- [docs/PROJECT_DOCUMENTATION.md](./docs/PROJECT_DOCUMENTATION.md) — Full technical report with Mermaid architecture & ER diagrams
- [docs/API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md) — Complete REST endpoint reference
- [docs/TESTING_REPORT.md](./docs/TESTING_REPORT.md) — Actual automated & live test results
- [docs/CODE0_USAGE.md](./docs/CODE0_USAGE.md) — Template for 5 genuine Code0 VS Code activities
- [docs/PROJECT_EXPLANATION.md](./docs/PROJECT_EXPLANATION.md) — Beginner-friendly walkthrough & 3-minute interview demo script
- [docs/FINAL_ASSESSMENT_CHECKLIST.md](./docs/FINAL_ASSESSMENT_CHECKLIST.md) — Frigga Cloud submission checklist

---

## Screenshots

_Add screenshots of your running application before submission:_
- Landing Page
- Job Seeker Dashboard, Find Jobs, Resume Preview Modal & Application Timeline
- Recruiter Dashboard, Job Posting Form & Applicant Management
- Admin Dashboard, Company & Job Moderation

---

## Known Limitations & Future Improvements

- **Known Limitations:** Live forgot-password email delivery requires configuring `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, and `FRONTEND_URL` in `backend/.env` (no dev console fallback is used; unconfigured SMTP returns `503`); interactive browser E2E checks across all 3 roles should be completed manually; Recharts creates a single >500 kB JS chunk warning during Vite build; notifications poll every 45 seconds rather than pushing via WebSockets.
- **Future Improvements:** Route-level `React.lazy()` code splitting, Socket.IO real-time notifications, `.ics` calendar invites, CSV/PDF reports for recruiters/admins, and Playwright E2E tests.

---

## GitHub Submission Commands

Run these from the project root after verifying `.env` is excluded by `.gitignore`:
```bash
git init
git add .
git status   # Confirm backend/.env and frontend/.env are NOT listed!
git commit -m "Complete JobTrack MERN Job Portal & Application Tracking System"
git branch -M main
git remote add origin https://github.com/<your-username>/JobTrack.git
git push -u origin main
```
