# ClearSlot — Clear Clinic Booking MVP

A fictional healthtech MVP built with Node.js, Express, and MongoDB. Works
both **online** (full functionality) and **offline** (cached shells +
public directory), per the brief's "no private data in cache" rule.

> **Demo project.** All data is fictional. No real medical records,
> diagnoses, prescriptions, or test results are stored.

## Current status

**Phase 5 — Schedule and Availability Engine.**

- [x] `models/Schedule.js` — recurring weekly blocks per doctor
- [x] Overlap prevention at the service layer
- [x] `utils/timeUtils.js` — WAT-safe date parsing, slot generation
- [x] `services/scheduleService.js` — availability computation
- [x] `GET /api/doctors/:id/availability` — public, cached, supports date or range
- [x] Seed: realistic schedules for all 13 doctors
- [x] All times stored in UTC, presented in WAT (Africa/Lagos)

## Offline architecture

| Category                            | Offline behavior                       |
| ----------------------------------- | -------------------------------------- |
| Static HTML / CSS / JS shells       | ✅ Cached by service worker (Phase 15) |
| Public clinic + doctor directory    | ✅ Cached (`public` cache header)      |
| **Public availability data**        | ✅ **Cached** (`public` cache header)  |
| Auth (register / login / logout)    | ❌ Requires connection (`no-store`)    |
| Any authenticated request           | ❌ Requires connection (`no-store`)    |
| Any response containing patient PII | ❌ Never cached (`no-store`)           |

## Scripts

| Command           | Purpose                               |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Start with nodemon                    |
| `npm start`       | Production start                      |
| `npm run dbcheck` | Verify MongoDB connection + indexes   |
| `npm run seed`    | Load fictional demo data (idempotent) |

## Demo credentials

| Role              | Email                                               | Password          |
| ----------------- | --------------------------------------------------- | ----------------- |
| Patient           | `demo.patient@clearslot.test`                       | `PatientDemo123!` |
| Clinic admin (×5) | `{lekki,ikeja,wuse,ph,bodija}.admin@clearslot.test` | `AdminDemo123!`   |

## API surface (Phases 1–5)

| Method | Path                            | Auth   | Cache    | Purpose                         |
| ------ | ------------------------------- | ------ | -------- | ------------------------------- |
| GET    | `/api/health`                   | —      | no-store | Service + DB health             |
| GET    | `/api/ping`                     | —      | no-store | Connectivity check              |
| POST   | `/api/auth/register`            | —      | no-store | Create patient account          |
| POST   | `/api/auth/login`               | —      | no-store | Log in (sets cookie)            |
| POST   | `/api/auth/logout`              | —      | no-store | Log out                         |
| GET    | `/api/auth/me`                  | Cookie | no-store | Who am I                        |
| GET    | `/api/patients/me`              | Cookie | no-store | Read own profile                |
| PATCH  | `/api/patients/me`              | Cookie | no-store | Update own profile              |
| GET    | `/api/clinics`                  | —      | public   | List clinics (search/filter)    |
| GET    | `/api/clinics/meta/filters`     | —      | public   | Available cities + specialties  |
| GET    | `/api/clinics/:id`              | —      | public   | Single clinic with doctors      |
| GET    | `/api/doctors`                  | —      | public   | List doctors                    |
| GET    | `/api/doctors/:id`              | —      | public   | Single doctor with clinic       |
| GET    | `/api/doctors/:id/availability` | —      | public   | Available slots (date or range) |

## License

MIT

---

## Phase 6 — Appointment Booking Engine

**How double-booking is prevented:**

The `Appointment` schema declares a **partial unique index** on `(doctor, startAt)` filtered to `status: "confirmed"`. When two patients attempt to book the same slot, MongoDB serializes the two inserts at the storage engine level — exactly one succeeds, the other throws `E11000` and the API returns `409`. When a booking is cancelled or completed, it drops out of the partial index and the slot is instantly free again, with zero extra code.

**Reschedule atomicity:** reschedule is a single `findOneAndUpdate` on the appointment document. MongoDB guarantees per-document atomicity, so the old slot is released and the new slot is reserved in one indivisible operation. If the new slot is already booked, the update fails and the appointment stays on its original slot. No transaction needed — no second document is touched.

**New endpoints:**

| Method | Path                               | Auth             | Purpose              |
| ------ | ---------------------------------- | ---------------- | -------------------- |
| POST   | `/api/appointments`                | Cookie + patient | Book a slot          |
| GET    | `/api/appointments/mine`           | Cookie + patient | My appointments      |
| GET    | `/api/appointments/:id`            | Cookie + patient | Single appointment   |
| PATCH  | `/api/appointments/:id/reschedule` | Cookie + patient | Move to another slot |
| PATCH  | `/api/appointments/:id/cancel`     | Cookie + patient | Cancel               |

**Notes field:** appointments carry an optional `notes` string (max 500 chars) for non-clinical context only (e.g. _"first visit"_). Per the brief, no diagnoses, prescriptions, or test results are stored. Epic 6 (later) will add a richer admin-side notes view — still non-clinical.

---

## Phase 7 — Patient Dashboard Backend

**One-call dashboard.** `GET /api/dashboard` returns everything the patient dashboard needs:
welcome (first name, greeting, member-since), next appointment, upcoming list (soonest first),
recent history (completed + cancelled, most recent first), and exact counts per status.
Each appointment is enriched with WAT display strings (`displayStart`, `displayEnd`, `displayDate`)
and a `countdown` object (`isToday`, `isTomorrow`, `isWithin24h`, `daysUntil`, `hoursUntil`).
The frontend needs zero timezone math.

**Bucketed appointments.** `GET /api/appointments/mine?bucket=upcoming|history|completed|cancelled|all`
filters the flat list. No bucket is a synonym for `all` (backward compatible with Phase 6).

**Booking message fix.** Rebooking your own slot now returns
_"You already have an appointment at that time (ref CS-XXXXX)"_ instead of the
misleading _"slot no longer available"_. The `createBooking` conflict check
was moved ahead of slot validation.

**New endpoint:**

| Method | Path             | Auth             | Purpose                |
| ------ | ---------------- | ---------------- | ---------------------- |
| GET    | `/api/dashboard` | Cookie + patient | Full dashboard payload |

**Updated endpoint:**

| Method | Path                              | Auth             | Purpose                   |
| ------ | --------------------------------- | ---------------- | ------------------------- |
| GET    | `/api/appointments/mine?bucket=…` | Cookie + patient | Filtered appointment list |

**No caching.** Dashboard data is patient-specific and served with `Cache-Control: no-store`.
The offline-first story remains unchanged: patient data never touches a cache.

---

## Phase 8 — Clinic Admin Backend

All admin routes live under `/api/admin/*` and are guarded by three middleware
in sequence:

1. `authRequired` — session cookie must verify
2. `requireRole(CLINIC_ADMIN)` — only clinic admins
3. `requireOwnClinic` — session must be linked to a clinic; sets `req.adminClinicId`

**Every service call uses `req.adminClinicId` as a filter.** Client-supplied
`clinic`, `clinicId`, or `adminClinicId` values are ignored. Cross-clinic
lookups return `404` (not `403`) to prevent enumeration.

### Endpoints

| Method | Path                                     | Purpose                                                     |
| ------ | ---------------------------------------- | ----------------------------------------------------------- |
| GET    | `/api/admin/stats`                       | Clinic dashboard counts                                     |
| GET    | `/api/admin/doctors`                     | List own-clinic doctors (`?q=&specialty=&active=`)          |
| POST   | `/api/admin/doctors`                     | Create doctor                                               |
| GET    | `/api/admin/doctors/:id`                 | Doctor detail                                               |
| PATCH  | `/api/admin/doctors/:id`                 | Update doctor                                               |
| DELETE | `/api/admin/doctors/:id`                 | Soft-delete (blocks if upcoming appointments)               |
| PATCH  | `/api/admin/doctors/:id/reactivate`      | Reactivate                                                  |
| GET    | `/api/admin/doctors/:doctorId/schedules` | List schedules                                              |
| POST   | `/api/admin/doctors/:doctorId/schedules` | Create schedule block                                       |
| DELETE | `/api/admin/schedules/:id`               | Deactivate (blocks if appointments in block)                |
| GET    | `/api/admin/appointments`                | List (`?date=&from=&to=&doctorId=&status=&q=&page=&limit=`) |
| GET    | `/api/admin/appointments/:id`            | Appointment detail                                          |
| PATCH  | `/api/admin/appointments/:id/complete`   | Mark completed (frees slot)                                 |
| PATCH  | `/api/admin/appointments/:id/cancel`     | Cancel (frees slot)                                         |

### Safety guarantees

- **Doctor deactivation** is blocked when the doctor has future confirmed appointments (`409`).
- **Schedule block deletion** is blocked when any future confirmed appointment falls within that block's weekday + time range (`409`). Up to 5 conflicting references are returned so the admin can find them.
- **Completing or cancelling an appointment** drops the document out of the partial unique index (Phase 6), so the slot is instantly available for re-booking.
- **Appointment status changes** are single-document atomic — no partial state.
- **Cross-clinic attempts return 404**, never 403. An admin cannot learn whether a resource exists in another clinic.

---

## Phase 9 — Frontend Foundation

The frontend is now real. Every page under `public/` uses a shared design
system and shared JavaScript. No frameworks, no bundler, no npm packages —
just ES modules served directly by Express.

### Design system

- **`public/css/variables.css`** — every color, spacing value, radius, shadow, typography token the app will ever use. Later phases reference tokens; they never hardcode a hex value.
- **`public/css/reset.css`** — modern reset (box-sizing, focus-visible, reduced-motion).
- **`public/css/base.css`** — typography, layout primitives, skip link, offline banner.
- **`public/css/components.css`** — header/nav, buttons, badges, cards, forms, hero, step list, chip grid, CTA panel, footer, toast, modal.
- **`public/css/utilities.css`** — small, non-generative helpers.
- **`public/css/app.css`** — single entry point that `@import`s everything. Every page links only this file.

### Shared JavaScript (ES modules)

- **`js/api.js`** — the only place `fetch` is called. Sends credentials, throws typed `ApiError`, fails fast offline.
- **`js/toast.js`** — non-blocking notifications (`toast.success`, `.error`, `.warn`, `.info`).
- **`js/modal.js`** — accessible dialog helpers (`confirmDialog`, `alertDialog`) with focus trap and Escape.
- **`js/validate.js`** — client-side validators mirroring server rules; field-level error helpers.
- **`js/format.js`** — WAT-aware date/time display helpers.
- **`js/auth.js`** — `getCurrentUser`, `logout`, `requireAuth`, `requireRole`. Never stores anything client-side; the session lives in the httpOnly cookie.
- **`js/nav.js`** — mobile menu, active-link marking, auth-aware header actions.
- **`js/app.js`** — boot: nav, offline banner, footer year. Loaded on every page.

### Pages

- **`index.html`** — real homepage: hero with search, "how it works", specialties grid, CTA, footer.
- **Placeholders** for every subsequent phase: `clinics.html`, `clinic-details.html`, `doctor.html`, `login.html`, `register.html`, `dashboard.html`, `profile.html`, `booking.html`, `booking-confirmation.html`, `offline.html`, and `admin/{dashboard,doctors,schedules,appointments}.html`. Each is a fully formed HTML page with the site header, footer, and a "coming in Phase X" card.
- **`404.html`** — restyled to match the design system.

### What "offline-aware" means in Phase 9

- The offline banner (`<div id="offline-banner">`) shows when `navigator.onLine` is false. It tells users clearly that signing in and booking require a connection — the honest behavior the brief's "no private data in cache" rule demands.
- `api.js` short-circuits offline: it throws `ApiError(0, 'You are offline...')` before attempting `fetch`, so future UI code can distinguish offline from server errors cleanly.
- Service worker, manifest, and installable PWA arrive in Phase 15.

### Visual identity

The palette intentionally sits in the healthcare space — deep medical teal
(`#0b6d5a`) as the primary, rich blue as the secondary, soft mint as the
subtle background, off-white paper for surfaces, charcoal ink for text, and
amber/danger for state. Typography is system-ui with tight tracking on
headlines. Components avoid the generic SaaS look: cards are bordered, not
shadowed to death; the hero has a real product-shaped visual (a mini
appointment card), not a stock photo; buttons use a small `translateY` on
`:active` rather than the usual scale-up lift.

---

## Phase 9.5 — Premium design upgrade

The Phase 9 foundation was functional. This upgrade makes it premium without
adding a single dependency or build step.

### Brand assets

- **`public/icons/favicon.svg`** — the app icon: gradient teal tile, three slot dots, one ECG pulse.
- **`public/icons/logo-mark.svg`** — the standalone mark (used by the PWA manifest in Phase 15).
- **`public/icons/logo-mark-inverse.svg`** — the mark without its outer tile, for dark surfaces.

The wordmark is rendered as HTML text (not baked into the SVG) so it always uses the page's own font stack and stays selectable.

### Design system refinements

- **`variables.css`** — expanded palette (`teal-950`, `blue-200`, `ink-950`, `violet`), gradient tokens, `--transition-reveal`, `--tracking-*` tokens, refined shadow scale (`--shadow-xl`, `--shadow-brand`), tighter radii (`--radius-lg: 14px`, `--radius-xl: 20px`).
- **`components.css`** — sticky header that adds shadow on scroll, buttons with gradient shine sweep, hero with grid-mesh background + floating confirmation badge, trust bar with counters, featured-clinic cards with skeleton loaders, testimonials with initials avatars, native `<details>`-based FAQ accordion, richer CTA panel with layered radial highlights.
- **`animations.css`** — scroll reveal, stagger groups, and a full `prefers-reduced-motion` fallback that strips every transition.
- **`animations.js`** — IntersectionObserver-based reveal + counters, sticky-header watcher, scroll progress bar, back-to-top button.

### Homepage

Now includes: hero (with grid mesh, floating badge, mock card), animated trust bar, **three live featured clinics** fetched from `/api/clinics?limit=3` with skeleton loading, three-step how-it-works, specialties grid, patient testimonials, FAQ accordion, CTA, footer. All content is either real backend data or clearly fictional.

### Everywhere

Every page now ships the correct `<link rel="icon" type="image/svg+xml">`, `<link rel="apple-touch-icon">`, `<link rel="mask-icon">` tags. Every page includes the scroll progress bar and back-to-top button (injected by JS). Every page respects reduced-motion.

---

## Phase 17 — Epic 6: Health Record Notes

Non-clinical notes on appointments, written by clinic admins and visible to
patients. Explicitly **not** a medical record feature — the brief forbids
storing diagnoses, prescriptions, or test results, and ClearSlot enforces this
at three layers:

1. **UI disclaimer** on both the admin modal and the patient view.
2. **Server-side keyword filter** (`utils/notesFilter.js`) that rejects notes
   containing clinical terms (diagnosis, prescription, mg, dosage, X-ray,
   lab result, etc.).
3. **Length cap** of 1000 characters.

### Admin endpoint

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| PATCH | `/api/admin/appointments/:id/notes` | Cookie + clinic admin | Add/edit non-clinical note |

Request body: `{ text: "Please bring your insurance card next time." }`

Response includes the full appointment with `adminNotes: { text, authorName, updatedAt }`.

### Patient visibility

`adminNotes` is included in every appointment returned by `/api/dashboard`
and `/api/appointments/mine`. The admin's internal ObjectId is stripped
before the response leaves the server — only `authorName` and `updatedAt`
reach the browser.

### Audit trail

Every note update pushes an entry to `statusHistory` with
`action: "notes_updated"`. The full history is queryable from the admin
appointment detail view.
