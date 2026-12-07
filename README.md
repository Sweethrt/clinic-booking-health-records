# ClearSlot — Clear Clinic Booking MVP

**Live Demo:** [https://clinic-booking-health-records.onrender.com/](https://clinic-booking-health-records.onrender.com/)

ClearSlot is a fictional healthtech MVP built for the Nigerian market. It allows patients to discover clinics, find doctors, and book appointments in real-time. Clinic administrators have a dedicated dashboard to manage their doctors, schedules, and patient flow.

> **Demo Project Notice:** All clinics, doctors, and patients are fictional. This application does not store real medical records, diagnoses, or prescriptions.

## ✨ Core Features

- **Public Directory:** Search and filter clinics by name, area, city, or specialty.
- **Visual Booking Calendar:** Dynamic date and time slot selection.
- **Real-Time Availability:** Server-Sent Events (SSE) instantly strike-through slots as they are booked by others.
- **Double-Booking Prevention:** Strict database-level unique indexes prevent race conditions.
- **Patient Dashboard:** Upcoming and past appointments, countdown timers, and profile management.
- **Clinic Admin Dashboard:** Manage doctors, weekly schedules, appointments, and view analytics.
- **Trust & Reviews:** Admins can verify doctors and approve patient reviews.
- **Progressive Web App (PWA):** Fully installable, offline-capable, and respects low-data connections.
- **Dark Mode:** System-aware and manually toggleable.
- **Secure by Design:** Helmet CSP, rate limiting, timing-attack defense, and HTTPOnly cookies.

## 🛠 Technology Stack

- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose
- **Frontend:** Vanilla HTML5, CSS3, ES Modules (No heavy frameworks)
- **Authentication:** JWT (HTTPOnly cookies), bcrypt

## 🚀 Local Setup

1. **Install dependencies:** `npm install`
2. **Environment Variables:** Create a `.env` file in the root and add `PORT`, `MONGODB_URI`, and `JWT_SECRET`.
3. **Seed Demo Data:** `npm run demo`
4. **Start Server:** `npm run dev`

## 🔑 Demo Credentials

| Role             | Email                         | Password          |
| :--------------- | :---------------------------- | :---------------- |
| **Patient**      | `demo.patient@clearslot.test` | `PatientDemo123!` |
| **Clinic Admin** | `lekki.admin@clearslot.test`  | `AdminDemo123!`   |

## 🧪 Testing

Run the automated test suite (Auth, Booking, Race Conditions, Admin authorization) with `npm test`.
