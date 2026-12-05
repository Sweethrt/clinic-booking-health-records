A fictional healthtech MVP built with Node.js, Express, and MongoDB. Works
both **online** (full functionality) and **offline** (cached shells +
public directory), per the brief's "no private data in cache" rule.

> **Demo project.** All data is fictional. No real medical records,
> diagnoses, prescriptions, or test results are stored.

## Current status

**Phase 3 — Authentication and User Management.**

- [x] bcrypt password hashing (10 rounds)
- [x] JWT session cookie (httpOnly, sameSite=lax, 7-day TTL)
- [x] `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`
- [x] `/api/patients/me` GET and PATCH
- [x] Role middleware (`authRequired`, `requireRole`)
- [x] Rate limiting on register and login (10 req / 15 min / IP)
- [x] `Cache-Control: no-store` on every `/api/*` response
- [x] `/api/ping` for frontend connectivity detection
- [x] `JWT_SECRET` gate at startup
- [x] Centralized error handler distinguishes expected vs. unexpected errors
- [x] Session token **never** returned in JSON — httpOnly cookie only

## Offline architecture

| Category                            | Offline behavior                        |
| ----------------------------------- | --------------------------------------- |
| Static HTML / CSS / JS shells       | ✅ Cached by service worker (Phase 15)  |
| Public clinic directory             | ✅ Cached read-only snapshot (Phase 15) |
| Auth (register / login / logout)    | ❌ Requires connection (by design)      |
| Any authenticated request           | ❌ Requires connection (by design)      |
| Any response containing patient PII | ❌ Never cached (enforced by no-store)  |

The app **gracefully degrades**: offline visitors see the cached directory
and a clear "you are offline — sign in when you reconnect" state. No
feature ever shows a blank screen or raw error.

## Requirements

- Node.js **20 LTS+**, npm **10+**
- MongoDB (local or free Atlas cluster)

## Setup

```powershell
npm install
Copy-Item .env.example .env
# Fill in MONGODB_URI and JWT_SECRET in .env
npm run dbcheck
npm run dev
```
