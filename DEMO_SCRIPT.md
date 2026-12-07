# ClearSlot Live Demo Script

## Pre-requisites
1. Run `npm run demo` to reset the database.
2. Open a fresh Incognito window.

## Act 1: The Guest (Discovery & Booking)
1. **Homepage:** Open `http://localhost:5000`. Point out the premium hero, the Unsplash imagery, the trust counters, and the Dark Mode toggle.
2. **Search:** Click "Browse Clinics". Type "Lekki". 
3. **Clinic Profile:** Open "Lekki Medical Centre". Point out the verified blue badge next to Dr. Adaeze Nwosu.
4. **Doctor Profile:** Click Dr. Adaeze. Show the visual calendar.
5. **Real-time Magic:** (Have a second laptop or phone ready logged in as `demo.patient@clearslot.test`). Book the 10:00 AM slot on the second device. Watch the 10:00 AM slot instantly strike through on your main screen (SSE).
6. **Booking:** Click the 10:20 AM slot. You will be redirected to log in.
7. **Login:** Sign in with `demo.patient@clearslot.test` / `PatientDemo123!`.
8. **Confirm:** You are redirected back to confirm the booking. Click "Confirm". Show the confetti animation and the receipt.

## Act 2: The Patient Dashboard
1. **Dashboard:** Navigate to "My Dashboard".
2. **Upcoming:** Show the "Next appointment" card with the countdown.
3. **History:** Go to the "History" tab. Click "Leave Review" on the completed appointment.
4. **Review:** Give it 5 stars, type a review, and submit. It will say "Pending approval".
5. **Admin Note:** Point out the "Note from Clinic" on one of the cards.

## Act 3: The Clinic Admin
1. **Login:** Log out. Log in as `lekki.admin@clearslot.test` / `AdminDemo123!`.
2. **Dashboard:** Show the analytics chart and the stats (Patients, Appointments).
3. **Inbox:** Go to the Inbox. Open the "Inquiry about pediatric services". Mark it as read.
4. **Reviews:** Go to Reviews. Approve the pending review you just left in Act 2.
5. **Verification:** Go to Doctors. Click "Verify" on Dr. Funmi Adebayo. Show the blue checkmark appear.
6. **Appointments:** Go to Appointments. Mark the 10:20 AM booking as "Completed".
7. **Notes:** Add a non-clinical note (e.g., "Patient prefers afternoon appointments").
8. **Tracking:** (Optional) Go back to the home page, use the "Track Booking" feature with the reference code from Act 1 to show the status is now "Completed".

## Act 4: Mobile & PWA
1. Open DevTools (F12), toggle the Device Toolbar (iPhone 12).
2. Show the Mobile Bottom Navigation.
3. Show the responsive tables (Schedules page).
4. Go to the Application tab -> Manifest. Point out the App Name and Icons. Click the "Install" icon in the URL bar.
5. Switch DevTools to "Offline". Refresh the page. Show the offline fallback page.
