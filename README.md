A fictional healthtech MVP built with Node.js, Express, and MongoDB. Patients
will be able to browse clinics, book appointments, and view their appointment
history. Clinic admins will manage their own clinic's doctors, schedules, and
appointments.

> **Demo project.** All clinics, doctors, patients, and appointments are
> fictional. This application does **not** store real diagnoses, prescriptions,
> laboratory results, or any real medical records.

## Current status

**Phase 2 — MongoDB and Mongoose foundation.**

- [x] Mongoose installed
- [x] `config/db.js` connection module
- [x] `config/constants.js` shared enums
- [x] `utils/schemaOptions.js` shared schema options
- [x] `utils/dbState.js` health-check helpers
- [x] `utils/checkDb.js` standalone connection checker
- [x] `models/User.js` — patients + clinic admins, unique email, role enum
- [x] `models/Clinic.js` — text search index, city/area compound index
- [x] `models/index.js` barrel export
- [x] `/api/health` now reports database state
- [x] Server refuses to start without a database connection
- [x] `npm run dbcheck` verifies the connection

## Requirements

- Node.js **20 LTS** or newer
- npm **10** or newer
- MongoDB — local (Community Server) or a free Atlas cluster

## Setup

```powershell
npm install
Copy-Item .env.example .env
# Then edit .env and fill in MONGODB_URI (Atlas or local).
```
