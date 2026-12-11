# SKILLMAP — Dynamic Skill Intelligence Platform

> **Mapping Student Capabilities with Evolving Industry Requirements.**

SKILLMAP is a full-stack web platform designed to bridge the gap between academic curricula and industry engineering requirements. It connects **Students**, **Colleges / Placement Cells**, and **Recruiters** around real, explainable skill data.

---

## Core Workflow

1. **Student Registration & Profile** — Academic department, graduation year, target career role, and recruitment privacy toggles.
2. **PDF Resume Upload & Extraction** — Validates PDF signature (`%PDF-`) and 5 MB limit, extracts real text via `pdf-parse`, and runs Gemini AI structured extraction with a transparent deterministic rule-based NLP fallback (plus clear reporting for scanned image PDFs without OCR).
3. **Skill Intelligence Engine** — Organizes skills across 7 standardized domains (`Programming Languages`, `Frontend`, `Backend`, `Database`, `AI and Data`, `Tools`, `Cloud and DevOps`), avoids duplicates, preserves document evidence, and requires explicit proficiency verification.
4. **Industry Role Mapping & Skill Gap Analysis** — Evaluates unweighted match %, weighted match %, and proficiency-adjusted readiness against 10+ industry role benchmarks with full formula transparency.
5. **Personalized Learning Roadmap** — Converts prioritized missing skills into weekly study steps with estimated durations, official documentation links, and persistent completion tracking.
6. **Jobs, Internships & Privacy-First Recruiting** — Matches students against opportunities by real skill overlap and allows recruiters to discover only opt-in student profiles.
7. **College Admin Analytics** — Cohort readiness analytics, common skill gaps, role requirement management, and CSV report export.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router DOM, Axios, Recharts, Lucide React, Motion
- **Backend:** Node.js, Express, JWT Authentication, `bcryptjs`, Multer, `pdf-parse`, `express-rate-limit`
- **Database:** MongoDB Atlas via Mongoose schemas (with automatic local persistent JSON store fallback in `./data/skillmap-db.json` when `MONGODB_URI` is not set)
- **AI Engine:** `@google/genai` (`gemini-4-hydrogen`) server-side integration with deterministic NLP fallback

---

## Local Setup (Windows / macOS / Linux in VS Code)

### 1. Prerequisites
- **Node.js** `v20+` or `v22+` (`node -v`)
- **npm** `v10+` (`npm -v`)
- Optional: **MongoDB Atlas** cluster connection string (if omitted, SKILLMAP automatically persists data locally in `./data/skillmap-db.json`)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Configure values in `.env`:
- `PORT=3000`
- `MONGODB_URI=` *(optional MongoDB Atlas SRV URI)*
- `GEMINI_API_KEY=` *(optional Gemini API key for AI-enhanced resume parsing)*
- `ADMIN_PASSCODE=` *(optional passcode for provisioning College Admin access)*

### 4. Run in Development
```bash
npm run dev
```
- Application & API run on `http://localhost:3000`
- Health check: `GET http://localhost:3000/api/health`

### 5. Build & Production Start
```bash
npm run build
npm start
```

---

## Security & Privacy Safeguards

- **Password Hashing:** `bcryptjs` (salted cost factor 10).
- **Session Handling:** In-memory `Authorization: Bearer` JWT tokens paired with `HttpOnly`, `SameSite` cookies for "Remember session", avoiding `localStorage` token exposure.
- **Role-Based Access Control:** Open registration allows `student` and `recruiter` roles only. College Admin access uses a locked first-run claim flow or server-side `ADMIN_PASSCODE`.
- **Resume Upload Hardening:** Enforces `.pdf` extension, `application/pdf` MIME check, `%PDF-` magic-byte verification, 5 MB file size cap, and path confinement.
- **Recruiter Privacy Enforcement:** Recruiters can only view students who explicitly enable `shareProfileWithRecruiters`, and resume summaries remain hidden unless `shareResumeWithRecruiters` is enabled.

---

## REST API Reference

### Authentication
- `POST /api/auth/register` — Register student or recruiter
- `POST /api/auth/login` — Authenticate with email and password
- `POST /api/auth/logout` — Clear session cookie
- `GET /api/auth/me` — Fetch authenticated user & role profile
- `GET /api/auth/admin-status` — Check first-run College Admin claim status
- `POST /api/auth/claim-admin` — Claim first-run College Admin access
- `POST /api/auth/demo-session` — Provision local Student or Recruiter preview workspace

### Student, Resumes & Skills
- `GET /api/students/profile` · `PUT /api/students/profile`
- `POST /api/resumes/upload` · `GET /api/resumes` · `GET /api/resumes/:id/analysis` · `DELETE /api/resumes/:id`
- `GET /api/skills/catalog` · `GET /api/skills` · `POST /api/skills` · `PUT /api/skills/:id` · `DELETE /api/skills/:id`
- `GET /api/notifications` · `PUT /api/notifications/:id/read` · `PUT /api/notifications/read-all`

### Industry Roles, Skill Gap, Roadmap & Opportunities
- `GET /api/industry/roles` · `GET /api/industry/roles/:id` · `POST /api/industry/roles` · `PUT /api/industry/roles/:id` · `DELETE /api/industry/roles/:id`
- `POST /api/skill-gap/analyze` · `GET /api/skill-gap/history`
- `GET /api/roadmap` · `POST /api/roadmap/generate` · `PUT /api/roadmap/:id/progress`
- `GET /api/opportunities` · `GET /api/opportunities/matches` · `POST /api/opportunities` · `POST /api/opportunities/:id/save`
- `POST /api/applications` · `GET /api/applications`

### College Admin & Recruiter Portals
- `GET /api/admin/dashboard` · `GET /api/admin/students` · `GET /api/admin/analytics` · `GET /api/admin/reports/csv`
- `GET /api/recruiter/dashboard` · `PUT /api/recruiter/profile` · `POST /api/recruiter/jobs` · `PUT /api/recruiter/jobs/:id` · `DELETE /api/recruiter/jobs/:id`
- `GET /api/recruiter/candidates` · `GET /api/recruiter/applications` · `PUT /api/recruiter/applications/:id/status`

---

## Deployment Notes
- **Unified Full-Stack Hosting (Recommended):** Host both Express and the built Vite frontend on **Cloud Run**, **Render**, or **Railway** (`npm run build && npm start`), backed by **MongoDB Atlas**.
- **GitHub Pages (Frontend Only):**
  1. In your GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions** (the included `.github/workflows/deploy-pages.yml` builds `dist/` automatically instead of serving unbuilt source `index.html`).
  2. GitHub Pages cannot run the Node.js/Express backend (`server.ts`). Host the backend on Render, Railway, or Cloud Run and set `VITE_API_URL` (e.g. `https://your-api.onrender.com/api`) in your GitHub Actions repository variables for full authentication, resume parsing, and database features.
- Never commit `.env`, `./data/`, or `./uploads/` to version control.
