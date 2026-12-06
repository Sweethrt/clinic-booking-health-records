# ClearSlot — Security Posture

This document describes the security controls implemented in ClearSlot
and the ones deliberately left out of MVP scope. It maps directly to the
project brief's "Authentication and Security" requirements.

## Transport and Headers

| Control                     | Implementation                                                                                  | Location          |
| --------------------------- | ----------------------------------------------------------------------------------------------- | ----------------- |
| **HTTPS + HSTS**            | `helmet` sets `Strict-Transport-Security: max-age=15552000; includeSubDomains`                  | `app.js`          |
| **Content Security Policy** | `default-src 'self'`; no inline scripts; `style-src 'unsafe-inline'` allowed (documented below) | `app.js`          |
| **X-Content-Type-Options**  | `nosniff` (helmet default)                                                                      | `app.js`          |
| **X-Frame-Options**         | `SAMEORIGIN` — blocks clickjacking                                                              | `app.js` (helmet) |
| **Referrer-Policy**         | `strict-origin-when-cross-origin`                                                               | `app.js`          |
| **X-Powered-By removed**    | `app.disable('x-powered-by')`                                                                   | `app.js`          |

**Note on `style-src 'unsafe-inline'`:** Allowing inline styles is a deliberate trade-off. The CSS-in-HTML pattern (`style="..."`) is used extensively in the app for responsive layout adjustments. CSS injection is much lower severity than JS injection (which we block via `script-src 'self'`), and no user-controlled strings ever reach a `style` attribute. Documented here so the trade-off is explicit.

## Authentication

| Control                     | Implementation                                                                       | Location                        |
| --------------------------- | ------------------------------------------------------------------------------------ | ------------------------------- |
| **Password hashing**        | bcryptjs, 10 rounds                                                                  | `services/authService.js`       |
| **Minimum password length** | 8 characters, enforced client + server                                               | `utils/validators.js`           |
| **Session storage**         | httpOnly, secure (prod), sameSite=lax cookie                                         | `controllers/authController.js` |
| **JWT algorithm**           | Explicit HS256 on sign and verify — prevents alg-confusion attacks                   | `authService`, `authRequired`   |
| **Token TTL**               | 7 days                                                                               | `authService.js`                |
| **Account enumeration**     | `login` runs a dummy bcrypt compare when the user does not exist — timing-consistent | `services/authService.js`       |
| **Same error message**      | "Invalid email or password" for both wrong-email and wrong-password                  | `services/authService.js`       |
| **JWT secret length**       | Server refuses to start if `JWT_SECRET` is under 32 chars                            | `server.js`                     |
| **No token in JSON**        | JWT lives only in the httpOnly cookie — never returned to the client                 | `controllers/authController.js` |

## Authorization

| Control                 | Implementation                                                                                          | Location                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------- |
| **Role-based access**   | `requireRole(...)` middleware                                                                           | `middleware/requireRole.js`      |
| **Clinic scoping**      | Every admin route reads `req.adminClinicId` from the session; client-supplied clinic values are ignored | `middleware/requireOwnClinic.js` |
| **Cross-clinic access** | Returns 404 (not 403) to prevent resource enumeration                                                   | All admin services               |
| **Inactive users**      | `authRequired` rejects users where `isActive: false`                                                    | `middleware/authRequired.js`     |

## Input Validation and Injection

| Control                        | Implementation                                                                                                                | Location              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| **Request body validation**    | Hand-rolled validators per endpoint                                                                                           | `utils/validators.js` |
| **Mongoose schema validation** | Every field has type, enum, minlength, match validators                                                                       | `models/*.js`         |
| **NoSQL injection**            | Mongoose (v5+) rejects `$` keys and `.` in field names by default; no `$where` usage anywhere; all queries use safe operators | `models/*.js`         |
| **Regex injection**            | User-supplied search strings pass through `escapeRegex` before `new RegExp()`                                                 | `utils/validators.js` |
| **Parameter pollution**        | `hpp` middleware rejects `?key=a&key=b` patterns                                                                              | `app.js`              |
| **ObjectId casting**           | All ID params pass through `mongoose.isValidObjectId` before querying                                                         | Every service         |
| **Body size limit**            | `express.json({ limit: '100kb' })`                                                                                            | `app.js`              |

## Rate Limiting

| Endpoint                   | Limit                      | Storage   |
| -------------------------- | -------------------------- | --------- |
| `/api/*` (global)          | 300 requests / 15 min / IP | In-memory |
| `/api/auth/login`          | 10 requests / 15 min / IP  | In-memory |
| `/api/auth/register`       | 10 requests / 15 min / IP  | In-memory |
| `/api/health`, `/api/ping` | Exempt (monitoring)        | —         |

Rate limits use `trust proxy` in production so they see real client IPs behind Render's proxy. **MVP limitation:** in-memory storage means multiple server instances would not share counters. If we ever scale horizontally, we will move to `rate-limit-redis`.

## Caching — The Privacy Boundary

The brief requires that private patient data is **never** cached. ClearSlot enforces this at the HTTP layer:

| Layer                                                      | Rule                                                                                                                              | Enforcement                 |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| **Every `/api/*` response**                                | `Cache-Control: no-store` (default)                                                                                               | `app.js` global middleware  |
| **Public directory only** (`/api/clinics`, `/api/doctors`) | Overridden to `public, max-age=60` via `publicCache`                                                                              | `middleware/publicCache.js` |
| **Service Worker**                                         | Explicitly returns early (no cache) for `/api/auth/*`, `/api/patients/*`, `/api/appointments*`, `/api/admin/*`, `/api/dashboard*` | `public/sw.js`              |

The Service Worker cannot cache httpOnly session cookies (browser restriction). Even if a future bug tried to cache an auth response, the browser refuses due to the `no-store` header.

## Error Handling

| Control                           | Implementation                                                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **No stack traces in production** | `payload.stack` is only included when `NODE_ENV !== 'production'`                                                        |
| **No raw DB errors**              | Mongoose `ValidationError` → 422 with field-level details; `CastError` → 404; everything else → 500 with generic message |
| **Consistent error shape**        | `{ status: 'error', message, details? }`                                                                                 |
| **Logging**                       | Only unexpected (5xx) errors are logged to `console.error`; expected 4xx are silent                                      |

## Secrets and Environment

| Control                   | Implementation                                                   |
| ------------------------- | ---------------------------------------------------------------- |
| **Environment variables** | `.env` (local), `.env.example` (documented template)             |
| **`.env` is Git-ignored** | Checked into `.gitignore` from Phase 1                           |
| **Secrets never in code** | `JWT_SECRET` and `MONGODB_URI` are read from `process.env` only  |
| **Render env vars**       | Configured in dashboard, never in the repo (see Phase 21)        |
| **Password rotation**     | Covered during development; documented in README for deployments |

## CSRF

Cross-Site Request Forgery is mitigated by cookie configuration:

- `sameSite: 'lax'` — the session cookie is **not** sent on cross-origin POST/PUT/PATCH/DELETE
- `httpOnly` — the cookie is not accessible to JavaScript
- All state-changing endpoints use POST/PATCH/DELETE — no GET requests mutate state

This is sufficient for an MVP. If the product later requires embedded third-party flows, we would add an explicit CSRF token (e.g., `csurf` or a double-submit cookie pattern).

## Deliberately Out of Scope (MVP)

Per the project brief, the following are explicitly **not** implemented:

- **Two-factor authentication** — out of scope
- **Password reset flow** — out of scope
- **Email verification** — out of scope
- **OAuth / social login** — out of scope
- **Audit logging to external SIEM** — out of scope
- **Storing real medical records** — explicitly forbidden by brief; `Appointment.notes` is capped at 500 chars and marked non-clinical
- **Payments / PCI** — out of scope
- **WAF / DDoS protection** — Render provides baseline protection; full WAF would require Cloudflare (Phase 21 optional)

## Dependency Audit

Run periodically:

```powershell
npm audit
npm audit fix
```
