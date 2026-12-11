# CarePanel — Patient Workspace + Medication Safety Module (MERN)

A full MERN website (MongoDB, Express, React, Node) built from the medication-safety-module starter.

**What's in it**
- Staff sign-in (JWT) with admin and staff roles. The first admin account is created from environment variables.
- Patients page: search, create, and open patient records.
- Patient workspace: basic details, previous medical history, lab reports (PDF/JPG/PNG upload and secure viewing), medications (ongoing/past), add new prescription, reminders placeholder.
- Duplicate-active-ingredient check against the patient's ongoing medications.
- Lab report files are stored in MongoDB (GridFS), so they survive redeploys on any host.
- One server: Express serves both the API (`/api/...`) and the built React site.

See **DEPLOY.md** for step-by-step instructions to put it online.

## Run on your computer

Requirements: Node.js 18+ and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
# 1. Configure the server
cd server
cp .env.example .env        # then edit .env: MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run dev                 # API on http://localhost:5000

# 2. In a second terminal, run the React app
cd client
npm install
npm run dev                 # open http://localhost:5173 (API calls are proxied to :5000)
```

Sign in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you set.

### Production build locally
```bash
npm run build      # from the project root: installs everything and builds the React app
npm start          # serves the site and API on http://localhost:5000 (reads server/.env)
```

## API overview
| Method | Path | Notes |
|---|---|---|
| POST | /api/auth/login | `{ email, password }` → `{ token, user }` |
| GET | /api/auth/me | current user |
| GET/POST | /api/auth/users | admin only: list / add staff accounts |
| GET | /api/patients?q= | list/search patients |
| POST | /api/patients | create patient |
| GET/PATCH | /api/patients/:id | read / update patient |
| GET | /api/medications/patient/:patientId | list medications |
| POST | /api/medications | add medication |
| PATCH | /api/medications/:id | e.g. `{ status: "past" }` |
| POST | /api/medications/check | duplicate-ingredient check |
| GET/POST | /api/lab-reports/patient/:patientId | list / upload (`report` field) |
| GET | /api/lab-reports/:id/file | download a report (auth required) |

All routes except login and `/api/health` need `Authorization: Bearer <token>`.

Add a staff account (as admin):
```bash
curl -X POST https://YOUR-SITE/api/auth/users \
  -H "Authorization: Bearer <admin token>" -H "Content-Type: application/json" \
  -d '{"name":"Nurse Priya","email":"priya@clinic.in","password":"a-long-password","role":"staff"}'
```

## Important clinical and privacy limitations
- This is a working application, not a validated clinical product.
- The safety check only flags duplicate active ingredients that were typed in. It has no drug-interaction rules. "No alert" does not mean a combination is safe. Interaction checks must come from a maintained drug knowledge base reviewed by clinicians.
- Before you store real patient data, have it reviewed for the privacy laws that apply to you (for example India's DPDP Act 2023), and add audit logging, backups, and a retention policy.
