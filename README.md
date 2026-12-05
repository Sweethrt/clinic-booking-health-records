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
