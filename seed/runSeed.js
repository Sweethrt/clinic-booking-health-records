// seed/runSeed.js — Drops database and creates the perfect demo state.

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const bcrypt = require('bcryptjs');

const Clinic = require('../models/Clinic');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Schedule = require('../models/Schedule');
const Appointment = require('../models/Appointment');
const Message = require('../models/Message');
const Review = require('../models/Review');
const scheduleService = require('../services/scheduleService');
const { ROLES } = require('../config/constants');
const { clinics, doctors, clinicAdmins, demoPatients, sampleAppointments, sampleMessages, sampleReviews } = require('./seedData');
const { generateBookingReference } = require('../utils/reference');
const { todayWATDateString, addDaysToWATDateString, weekdayForDateString } = require('../utils/timeUtils');

const BCRYPT_ROUNDS = 10;

function snapToWorkingDay(startDateStr, doctorWeekdays, direction) {
  const step = direction === 'prev' ? -1 : 1;
  let d = startDateStr;
  for (let i = 0; i < 14; i++) {
    if (doctorWeekdays.includes(weekdayForDateString(d))) return d;
    d = addDaysToWATDateString(d, step);
  }
  return startDateStr;
}

async function main() {
  try {
    await connectDB();
    console.log('[seed] Connected to database:', mongoose.connection.name);

    // 🚨 WIPE DATABASE 🚨
    await mongoose.connection.dropDatabase();
    console.log('[seed] Database dropped. Starting fresh...');

    // 1. Clinics
    const clinicByName = new Map();
    for (const c of clinics) {
      const doc = await Clinic.create(c);
      clinicByName.set(c.name, doc);
    }

    // 2. Doctors & Schedules
    const doctorByEmail = new Map();
    for (const d of doctors) {
      const clinic = clinicByName.get(d.clinicName);
      const doc = await Doctor.create({
        fullName: d.fullName, specialty: d.specialty, bio: d.bio, email: d.email, phone: d.phone,
        clinic: clinic._id, consultationDurationMinutes: d.consultationDurationMinutes,
        rating: d.rating, ratingCount: d.ratingCount, isVerified: d.isVerified,
      });
      doctorByEmail.set(d.email, doc);

      for (const s of d.schedules) {
        await Schedule.create({
          doctor: doc._id, clinic: clinic._id, weekday: s.weekday, startTime: s.startTime, endTime: s.endTime,
        });
      }
    }
    console.log(`[seed] Created ${clinics.length} clinics and ${doctors.length} doctors.`);

    // 3. Admins & Patients
    for (const a of clinicAdmins) {
      const clinic = clinicByName.get(a.clinicName);
      const passwordHash = await bcrypt.hash(a.password, BCRYPT_ROUNDS);
      await User.create({
        fullName: a.fullName, email: a.email.toLowerCase(), phone: a.phone,
        passwordHash, role: ROLES.CLINIC_ADMIN, clinic: clinic._id,
      });
    }
    
    const patientByEmail = new Map();
    for (const p of demoPatients) {
      const passwordHash = await bcrypt.hash(p.password, BCRYPT_ROUNDS);
      const doc = await User.create({
        fullName: p.fullName, email: p.email.toLowerCase(), phone: p.phone,
        passwordHash, role: ROLES.PATIENT, dateOfBirth: p.dateOfBirth,
      });
      patientByEmail.set(p.email.toLowerCase(), doc);
    }
    console.log(`[seed] Created admins and demo patient.`);

    // 4. Appointments
    const today = todayWATDateString();
    for (const a of sampleAppointments) {
      const patient = patientByEmail.get(a.patientEmail.toLowerCase());
      const doctor = doctorByEmail.get(a.doctorEmail);
      const schedules = await Schedule.find({ doctor: doctor._id }).lean();
      const doctorWeekdays = [...new Set(schedules.map(s => s.weekday))];

      const approxDate = addDaysToWATDateString(today, a.direction === 'prev' ? -a.approxDaysFromToday : a.approxDaysFromToday);
      const dateStr = snapToWorkingDay(approxDate, doctorWeekdays, a.direction);
      const startAt = new Date(`${dateStr}T${a.timeWAT}:00+01:00`);
      const endAt = new Date(startAt.getTime() + doctor.consultationDurationMinutes * 60000);

      await Appointment.create({
        reference: generateBookingReference(),
        patient: patient._id, doctor: doctor._id, clinic: doctor.clinic,
        startAt, endAt, durationMinutes: doctor.consultationDurationMinutes,
        status: a.status, notes: a.notes,
        statusHistory: [{ status: a.status, at: new Date(), action: 'created', by: 'system' }],
        cancelledAt: a.status === 'cancelled' ? new Date() : null,
        cancelledBy: a.status === 'cancelled' ? 'patient' : null,
        cancellationReason: a.status === 'cancelled' ? 'Changed plans.' : '',
      });
    }
    console.log(`[seed] Created sample appointments.`);

    // 5. Messages & Reviews
    for (const m of sampleMessages) {
      await Message.create(m);
    }
    for (const r of sampleReviews) {
      const patient = patientByEmail.get(r.patientEmail.toLowerCase());
      const doctor = doctorByEmail.get(r.doctorEmail);
      const appointment = await Appointment.findOne({ patient: patient._id, doctor: doctor._id, status: 'completed' });
      
      if (appointment) {
        await Review.create({
          appointment: appointment._id, patient: patient._id, doctor: doctor._id, clinic: doctor.clinic,
          rating: r.rating, text: r.text, isApproved: r.isApproved
        });
      }
    }
    console.log(`[seed] Created inbox messages and reviews.`);

    console.log('\n✅ [seed] DEMO RESET COMPLETE! You are ready to present.\n');
  } catch (err) {
    console.error('[seed] FAILED:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
