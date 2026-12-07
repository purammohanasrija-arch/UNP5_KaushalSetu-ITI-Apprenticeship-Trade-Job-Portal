# KaushalSetu — ITI Apprenticeship & Trade Job Portal

**KaushalSetu** is a full-stack, role-based recruitment portal connecting Industrial Training Institute (ITI) students and certified NCVT/SCVT technicians with verified industrial workshops, National Apprenticeship Promotion Scheme (NAPS) seats, and full-time trade jobs across India.

---

## Live Links & Documentation

- **Live Web App (Vercel):** https://unp-5-kaushal-setu-iti-apprenticesh.vercel.app
- **Backend API Health (Render):** https://kaushalsetu-api-4ghv.onrender.com/api/health
- **Detailed Project Report (PDF):** [`docs/KaushalSetu_Detailed_Project_Report.pdf`](./docs/KaushalSetu_Detailed_Project_Report.pdf)

---

## Key Features

- **Trade & City Filtering (`/jobs`, `/jobs/:id`):** Browse and filter openings across **8 ITI trades** (`Electrician`, `Welder`, `Fitter`, `CNC Machinist`, `Motor Mechanic`, `HVAC Technician`, `Electronics Mechanic`, `Turner`) and **8 industrial hubs** (`Pune`, `Chennai`, `Jamshedpur`, `Ahmedabad`, `Bengaluru`, `Faridabad`, `Vadodara`, `Nashik`), with stipend, shift, qualification, and safety-gear details.
- **Student Portal (`/student`, `/apply/:id`):** Maintain ITI institute details, NCVT/SCVT certificate numbers, skills, and resumes (file upload up to 2 MB or external URL), submit applications with duplicate-application protection, and track real-time hiring statuses (`applied`, `under_review`, `shortlisted`, `selected`, `completed`, `rejected`).
- **Employer Portal (`/employer`):** Register workshop profiles, post and manage trade openings once approved, and review/update candidate applications with employer notes.
- **Admin Governance (`/admin`):** Approve or reject employer registrations and moderate or remove job listings.
- **Role-Based Authentication:** Google Sign-In powered by Firebase Auth on the client and server-side Firebase Admin ID token verification in Express.

---

## Tech Stack & Architecture

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, Lucide Icons, Motion (`vercel.json` SPA rewrites) |
| **Backend** | Node.js, Express 4, CORS origin allowlisting (`FRONTEND_URL`) |
| **Database & ORM** | PostgreSQL (Neon, `ap-southeast-1`), Drizzle ORM, `pg` |
| **Authentication** | Firebase Authentication & Firebase Admin SDK |
| **Deployment** | Split-cloud: **Vercel** (Frontend SPA) + **Render** (Node API) + **Neon** (PostgreSQL) |

### Database Schema (`src/db/schema.js`)
On first boot against an empty PostgreSQL database, `src/db/bootstrap.js` automatically creates all 5 tables and seeds 5 verified employers and 10 initial NAPS/trade openings:
1. `users` — Firebase UID mapping and role assignment (`student`, `employer`, `admin`)
2. `student_profiles` — ITI institute, primary trade, skills array, NCVT/SCVT cert info, resume URL
3. `employers` — Workshop details, registration code, and admin `approval_status`
4. `jobs` — Trade openings, stipend, vacancies, shift details, and `moderation_status`
5. `applications` — Candidate applications with a unique `(job_id, student_user_id)` index

---

## Run Locally

**Prerequisites:** Node.js (v18+ recommended) and a PostgreSQL database URL.

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure environment variables**
   Copy [`.env.example`](./.env.example) to `.env` and fill in your values:
   - `DATABASE_URL` — PostgreSQL connection string
   - `ADMIN_EMAIL` — Email address granted admin privileges on sign-in
   - `FIREBASE_PROJECT_ID` — Firebase project ID (defaults to `firebase-applet-config.json`)
   - `FRONTEND_URL` — Allowed frontend origin(s) for CORS in production
   - `VITE_API_URL` — Backend API base URL when running frontend separately
3. **Start the development server**
   ```bash
   npm run dev
   ```
   Or build and start production mode:
   ```bash
   npm run build
   npm start
   ```

---

## Project Structure

```text
├── docs/
│   └── KaushalSetu_Detailed_Project_Report.pdf
├── src/
│   ├── components/         # Navbar, Footer, TradeImage
│   ├── context/            # AuthContext (Firebase Auth + backend role sync)
│   ├── db/                 # Drizzle schema, pool config, queries, auto-bootstrap/seed
│   ├── lib/                # API fetch wrapper (VITE_API_URL), Firebase web & admin init
│   ├── middleware/         # Express auth & admin verification middleware
│   └── pages/              # Home, Login, Jobs, JobDetail, Application, Student, Employer, Admin
├── server.js               # Express API server & static/health routes
├── vercel.json             # Vercel SPA rewrite configuration
├── vite.config.js          # Vite + Tailwind v4 configuration
└── .env.example            # Environment variable template
```
