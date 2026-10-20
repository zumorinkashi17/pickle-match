# PickleMatch — Local Setup Guide

## Prerequisites

Install these first:

- **Git** — https://git-scm.com/download/win
- **Node.js 18+** — https://nodejs.org
- **PostgreSQL 14+** — https://www.postgresql.org/download/windows/ (remember the `postgres` password)

---

## 1. Clone the repo (or update it)

**Fresh clone:**

```powershell
git clone https://github.com/zumorinkashi17/pickle-match.git
cd pickle-match
```

**If you already have it cloned:**

```powershell
git pull origin master
```

> All remaining commands start from the repo root unless stated otherwise.

---

## 2. Install backend dependencies

```powershell
cd backend
npm install
```

---

## 3. Create the database

Replace the password if yours is different. If `psql` is not recognized, use the full path like `"C:\Program Files\PostgreSQL\18\bin\psql.exe"`.

```powershell
$env:PGPASSWORD="admin123"
psql -U postgres -c "CREATE DATABASE picklematch_db;"
Remove-Item Env:PGPASSWORD
```

> If it says the database already exists, that's fine — skip it.

---

## 4. Create `backend/.env`

Run this from the `backend` folder. It generates a real JWT secret automatically.

```powershell
$secret = node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
@"
# Application
NODE_ENV=development
PORT=3000
CLIENT_URL=http://localhost:5173
JWT_EXPIRES_IN=1d
JWT_SECRET=$secret

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=picklematch_db
DB_USER=postgres
DB_PASSWORD=admin123

# Email (Gmail SMTP)
GMAIL_USER=picklematch.system@gmail.com
GMAIL_APP_PASSWORD=kpgkljgptxvpcoxx
"@ | Set-Content -Path .env
```

---

## 5. Create tables and seed courts

Still inside `backend`:

```powershell
node seed-courts.js
```

Expected output: `Seeding complete! Created: ..., Skipped ...`

---

## 6. Start the backend

```powershell
npm run dev
```

Expected output:

```
PostgreSQL connected successfully.
Server running at http://localhost:3000
```

---

## 7. Start the frontend (new terminal)

From the repo root:

```powershell
cd frontend
npm install
npm run dev
```

---

## 8. Open the app

- Frontend: http://localhost:5173
- API health check: http://localhost:3000/api/health
- Swagger docs: http://localhost:3000/api-docs

---

## Daily startup (after setup)

Terminal 1 (from repo root):

```powershell
cd backend
npm run dev
```

Terminal 2 (from repo root):

```powershell
cd frontend
npm run dev
```

---

## Troubleshooting

If the frontend shows API errors, confirm the backend is running on port `3000`. The Vite proxy is already configured for `3000`.
