// seed/runSeed.js
// Idempotent seed runner.
// Run with: npm run seed

require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const bcrypt = require('bcryptjs');

const Clinic = require('../models/Clinic');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Schedule = require('../models/Schedule');
const scheduleService = require('../services/scheduleService');
const { ROLES } = require('../config/constants');
const { clinics, doctors, clinicAdmins, demoPatients } = require('./seedData');

const BCRYPT_ROUNDS = 10;

async function findOrCreate(Model, filter, createFn, label, stats) {
  const existing = await Model.findOne(filter);
  if (existing) {
    stats[label].existing += 1;
    return existing;
  }
  const created = await createFn();
  stats[label].created += 1;
  return created;
}

async function main() {
  const stats = {
    clinics: { created: 0, existing: 0 },
    doctors: { created: 0, existing: 0 },
    clinicAdmins: { created: 0, existing: 0 },
    demoPatients: { created: 0, existing: 0 },
    schedules: { created: 0, existing: 0 },
  };

  try {
    await connectDB();
    console.log('[seed] database:', mongoose.connection.name);

    // ---- Clinics ----
    const clinicByName = new Map();
    for (const c of clinics) {
      const doc = await findOrCreate(Clinic, { name: c.name }, () => Clinic.create(c), 'clinics', stats);
      clinicByName.set(c.name, doc);
    }
    console.log(`[seed] clinics: ${stats.clinics.created} created, ${stats.clinics.existing} already existed`);

    // ---- Doctors ----
    const doctorByEmail = new Map();
    for (const d of doctors) {
      const clinic = clinicByName.get(d.clinicName);
      if (!clinic) {
        throw new Error(`Seed data inconsistent: doctor "${d.fullName}" references unknown clinic "${d.clinicName}"`);
      }
      const payload = {
        fullName: d.fullName,
        specialty: d.specialty,
        bio: d.bio,
        email: d.email,
        phone: d.phone,
        clinic: clinic._id,
        consultationDurationMinutes: d.consultationDurationMinutes,
        rating: d.rating,
        ratingCount: d.ratingCount,
      };
      const doc = await findOrCreate(Doctor, { email: d.email }, () => Doctor.create(payload), 'doctors', stats);
      doctorByEmail.set(d.email, doc);
    }
    console.log(`[seed] doctors: ${stats.doctors.created} created, ${stats.doctors.existing} already existed`);

    // ---- Schedules ----
    // Natural key: (doctor, weekday, startTime, endTime). Idempotent by lookup.
    for (const d of doctors) {
      const doctorDoc = doctorByEmail.get(d.email);
      if (!doctorDoc) continue;
      const clinic = clinicByName.get(d.clinicName);
      if (!clinic) continue;

      for (const s of d.schedules) {
        const existing = await Schedule.findOne({
          doctor: doctorDoc._id,
          weekday: s.weekday,
          startTime: s.startTime,
          endTime: s.endTime,
          isActive: true,
        });
        if (existing) {
          stats.schedules.existing += 1;
          continue;
        }

        // Overlap check protects against future seed-data edits that
        // accidentally make two blocks overlap for the same doctor/day.
        try {
          await scheduleService.assertNoOverlap({
            doctor: doctorDoc._id,
            weekday: s.weekday,
            startTime: s.startTime,
            endTime: s.endTime,
          });
        } catch (err) {
          throw new Error(
            `Seed data inconsistent: ${d.fullName} has overlapping ${s.weekday} blocks (${s.startTime}-${s.endTime}). Original error: ${err.message}`
          );
        }

        await Schedule.create({
          doctor: doctorDoc._id,
          clinic: clinic._id,
          weekday: s.weekday,
          startTime: s.startTime,
          endTime: s.endTime,
        });
        stats.schedules.created += 1;
      }
    }
    console.log(`[seed] schedules: ${stats.schedules.created} created, ${stats.schedules.existing} already existed`);

    // ---- Clinic admins ----
    for (const a of clinicAdmins) {
      const clinic = clinicByName.get(a.clinicName);
      if (!clinic) throw new Error(`Seed data inconsistent: admin "${a.email}" references unknown clinic "${a.clinicName}"`);
      const passwordHash = await bcrypt.hash(a.password, BCRYPT_ROUNDS);
      await findOrCreate(
        User,
        { email: a.email.toLowerCase() },
        () => User.create({
          fullName: a.fullName, email: a.email.toLowerCase(), phone: a.phone,
          passwordHash, role: ROLES.CLINIC_ADMIN, clinic: clinic._id,
        }),
        'clinicAdmins', stats
      );
    }
    console.log(`[seed] clinic admins: ${stats.clinicAdmins.created} created, ${stats.clinicAdmins.existing} already existed`);

    // ---- Demo patients ----
    for (const p of demoPatients) {
      const passwordHash = await bcrypt.hash(p.password, BCRYPT_ROUNDS);
      await findOrCreate(
        User,
        { email: p.email.toLowerCase() },
        () => User.create({
          fullName: p.fullName, email: p.email.toLowerCase(), phone: p.phone,
          passwordHash, role: ROLES.PATIENT, dateOfBirth: p.dateOfBirth,
        }),
        'demoPatients', stats
      );
    }
    console.log(`[seed] demo patients: ${stats.demoPatients.created} created, ${stats.demoPatients.existing} already existed`);

    console.log('[seed] OK');
  } catch (err) {
    console.error('[seed] FAILED:', err.message);
    if (err.code === 11000) {
      console.error('[seed] Duplicate key — check seed/seedData.js for duplicate natural keys.');
    }
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
