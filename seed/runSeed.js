// seed/runSeed.js
// Idempotent seed runner. Run with: npm run seed

require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const bcrypt = require('bcryptjs');

const Clinic = require('../models/Clinic');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Schedule = require('../models/Schedule');
const Appointment = require('../models/Appointment');
const scheduleService = require('../services/scheduleService');
const { ROLES } = require('../config/constants');
const {
  clinics, doctors, clinicAdmins, demoPatients, sampleAppointments,
} = require('./seedData');
const { generateBookingReference } = require('../utils/reference');
const {
  todayWATDateString, addDaysToWATDateString, weekdayForDateString,
} = require('../utils/timeUtils');

const BCRYPT_ROUNDS = 10;

async function findOrCreate(Model, filter, createFn, label, stats) {
  const existing = await Model.findOne(filter);
  if (existing) { stats[label].existing += 1; return existing; }
  const created = await createFn();
  stats[label].created += 1;
  return created;
}

// Snap a relative date to the nearest working day for a doctor.
function snapToWorkingDay(startDateStr, doctorWeekdays, direction) {
  const step = direction === 'prev' ? -1 : 1;
  let d = startDateStr;
  for (let i = 0; i < 14; i++) {
    if (doctorWeekdays.includes(weekdayForDateString(d))) return d;
    d = addDaysToWATDateString(d, step);
  }
  throw new Error('Could not find a working day within 14 days');
}

async function main() {
  const stats = {
    clinics: { created: 0, existing: 0 },
    doctors: { created: 0, existing: 0 },
    schedules: { created: 0, existing: 0 },
    clinicAdmins: { created: 0, existing: 0 },
    demoPatients: { created: 0, existing: 0 },
    sampleAppointments: { created: 0, existing: 0 },
  };

  try {
    await connectDB();
    console.log('[seed] database:', mongoose.connection.name);

    const clinicByName = new Map();
    for (const c of clinics) {
      const doc = await findOrCreate(Clinic, { name: c.name }, () => Clinic.create(c), 'clinics', stats);
      clinicByName.set(c.name, doc);
    }
    console.log(`[seed] clinics: ${stats.clinics.created} created, ${stats.clinics.existing} already existed`);

    const doctorByEmail = new Map();
    for (const d of doctors) {
      const clinic = clinicByName.get(d.clinicName);
      if (!clinic) throw new Error(`Doctor "${d.fullName}" references unknown clinic "${d.clinicName}"`);
      const payload = {
        fullName: d.fullName, specialty: d.specialty, bio: d.bio, email: d.email, phone: d.phone,
        clinic: clinic._id, consultationDurationMinutes: d.consultationDurationMinutes,
        rating: d.rating, ratingCount: d.ratingCount,
      };
      const doc = await findOrCreate(Doctor, { email: d.email }, () => Doctor.create(payload), 'doctors', stats);
      doctorByEmail.set(d.email, doc);
    }
    console.log(`[seed] doctors: ${stats.doctors.created} created, ${stats.doctors.existing} already existed`);

    // Schedules
    for (const d of doctors) {
      const doctorDoc = doctorByEmail.get(d.email);
      const clinic = clinicByName.get(d.clinicName);
      if (!doctorDoc || !clinic) continue;
      for (const s of d.schedules) {
        const existing = await Schedule.findOne({
          doctor: doctorDoc._id, weekday: s.weekday,
          startTime: s.startTime, endTime: s.endTime, isActive: true,
        });
        if (existing) { stats.schedules.existing += 1; continue; }
        try {
          await scheduleService.assertNoOverlap({
            doctor: doctorDoc._id, weekday: s.weekday,
            startTime: s.startTime, endTime: s.endTime,
          });
        } catch (err) {
          throw new Error(`Overlapping schedule on ${d.fullName} ${s.weekday} ${s.startTime}-${s.endTime}: ${err.message}`);
        }
        await Schedule.create({
          doctor: doctorDoc._id, clinic: clinic._id,
          weekday: s.weekday, startTime: s.startTime, endTime: s.endTime,
        });
        stats.schedules.created += 1;
      }
    }
    console.log(`[seed] schedules: ${stats.schedules.created} created, ${stats.schedules.existing} already existed`);

    // Clinic admins
    for (const a of clinicAdmins) {
      const clinic = clinicByName.get(a.clinicName);
      if (!clinic) throw new Error(`Admin "${a.email}" references unknown clinic "${a.clinicName}"`);
      const passwordHash = await bcrypt.hash(a.password, BCRYPT_ROUNDS);
      await findOrCreate(
        User, { email: a.email.toLowerCase() },
        () => User.create({
          fullName: a.fullName, email: a.email.toLowerCase(), phone: a.phone,
          passwordHash, role: ROLES.CLINIC_ADMIN, clinic: clinic._id,
        }),
        'clinicAdmins', stats
      );
    }
    console.log(`[seed] clinic admins: ${stats.clinicAdmins.created} created, ${stats.clinicAdmins.existing} already existed`);

    // Demo patients
    const patientByEmail = new Map();
    for (const p of demoPatients) {
      const passwordHash = await bcrypt.hash(p.password, BCRYPT_ROUNDS);
      const doc = await findOrCreate(
        User, { email: p.email.toLowerCase() },
        () => User.create({
          fullName: p.fullName, email: p.email.toLowerCase(), phone: p.phone,
          passwordHash, role: ROLES.PATIENT, dateOfBirth: p.dateOfBirth,
        }),
        'demoPatients', stats
      );
      patientByEmail.set(p.email.toLowerCase(), doc);
    }
    console.log(`[seed] demo patients: ${stats.demoPatients.created} created, ${stats.demoPatients.existing} already existed`);

    // Sample appointments
    const today = todayWATDateString();
    for (const a of sampleAppointments) {
      const patient = patientByEmail.get(a.patientEmail.toLowerCase());
      const doctor  = doctorByEmail.get(a.doctorEmail);
      if (!patient || !doctor) {
        throw new Error(`Appointment references unknown patient or doctor: ${a.patientEmail} / ${a.doctorEmail}`);
      }

      // Fetch doctor's working weekdays from their schedules.
      const schedules = await Schedule.find({ doctor: doctor._id, isActive: true }).lean();
      const doctorWeekdays = [...new Set(schedules.map((s) => s.weekday))];

      const approxDate = addDaysToWATDateString(today, a.direction === 'prev' ? -a.approxDaysFromToday : a.approxDaysFromToday);
      const dateStr = snapToWorkingDay(approxDate, doctorWeekdays, a.direction);
      const startAt = new Date(`${dateStr}T${a.timeWAT}:00+01:00`);
      const endAt   = new Date(startAt.getTime() + doctor.consultationDurationMinutes * 60000);

      const exists = await Appointment.findOne({
        patient: patient._id, doctor: doctor._id, startAt,
      });
      if (exists) { stats.sampleAppointments.existing += 1; continue; }

      await Appointment.create({
        reference: generateBookingReference(),
        patient: patient._id,
        doctor: doctor._id,
        clinic: doctor.clinic,
        startAt, endAt,
        durationMinutes: doctor.consultationDurationMinutes,
        status: a.status,
        notes: a.notes || '',
        statusHistory: [{ status: a.status, at: new Date(), action: 'created', by: 'system' }],
        cancelledAt: a.status === 'cancelled' ? new Date() : null,
        cancelledBy: a.status === 'cancelled' ? 'patient' : null,
        cancellationReason: a.status === 'cancelled' ? (a.notes || '') : '',
      });
      stats.sampleAppointments.created += 1;
    }
    console.log(`[seed] sample appointments: ${stats.sampleAppointments.created} created, ${stats.sampleAppointments.existing} already existed`);

    console.log('[seed] OK');
  } catch (err) {
    console.error('[seed] FAILED:', err.message);
    if (err.code === 11000) {
      console.error('[seed] Duplicate key — see seed/seedData.js for duplicate natural keys, or check the appointment unique index.');
    }
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();

