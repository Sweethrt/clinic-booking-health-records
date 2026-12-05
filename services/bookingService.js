// services/bookingService.js
// All booking logic lives here — create, reschedule, cancel, list.

const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const ApiError = require('../utils/apiError');
const { generateBookingReference } = require('../utils/reference');
const { getDoctorAvailability } = require('./scheduleService');
const {
  formatWATTime,
  formatWATFriendlyDate,
  computeCountdown,
} = require('../utils/timeUtils');

const ACTIVE = 'confirmed';

async function populated(id) {
  return Appointment.findById(id)
    .populate('patient', 'fullName email phone')
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city address phone')
    .lean();
}

// Enrich an appointment (lean object) with countdown + WAT display strings.
// Safe to call on any appointment regardless of status.
function enrich(appt, nowUtc = new Date()) {
  const start = appt.startAt instanceof Date ? appt.startAt : new Date(appt.startAt);
  const end = appt.endAt instanceof Date ? appt.endAt : new Date(appt.endAt);
  return {
    ...appt,
    displayStart: formatWATTime(start),
    displayEnd: formatWATTime(end),
    displayDate: formatWATFriendlyDate(start),
    countdown: computeCountdown(start, nowUtc),
  };
}

async function assertSlotIsValid({ doctorId, startAt }) {
  const start = new Date(startAt);
  if (Number.isNaN(start.getTime())) {
    throw new ApiError(422, 'startAt must be a valid ISO date.');
  }
  if (start.getTime() <= Date.now()) {
    throw new ApiError(422, 'Cannot book a slot in the past.');
  }
  const dateStr = watDateStringFor(start);
  const availability = await getDoctorAvailability({
    doctorId, fromDateStr: dateStr, days: 1,
  });
  const day = availability.days[0];
  const slot = day.slots.find((s) => s.startAt === start.toISOString());
  if (!slot) {
    throw new ApiError(409, 'This slot is no longer available.');
  }
  return { startAt: new Date(slot.startAt), endAt: new Date(slot.endAt) };
}

function watDateStringFor(date) {
  const wat = new Date(date.getTime() + 60 * 60 * 1000);
  const y = wat.getUTCFullYear();
  const m = String(wat.getUTCMonth() + 1).padStart(2, '0');
  const d = String(wat.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function assertNoPatientConflict({ patientId, startAt, endAt, excludeId }) {
  const query = {
    patient: patientId,
    status: ACTIVE,
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  };
  const conflict = await Appointment.findOne(query).select('reference startAt endAt').lean();
  if (conflict) {
    throw new ApiError(
      409,
      `You already have an appointment at that time (ref ${conflict.reference}).`,
    );
  }
}

async function createBooking({ patientId, doctorId, startAt, notes }) {
  if (!mongoose.isValidObjectId(doctorId)) {
    throw new ApiError(404, 'Doctor not found.');
  }
  const doctor = await Doctor.findOne({ _id: doctorId, isActive: true }).lean();
  if (!doctor) throw new ApiError(404, 'Doctor not found.');

  const start = new Date(startAt);
  if (Number.isNaN(start.getTime())) {
    throw new ApiError(422, 'startAt must be a valid ISO date.');
  }

  // Phase 7: patient-conflict check FIRST so rebooking your own slot returns
  // a clear "you already have an appointment" message instead of the
  // misleading "slot no longer available" that resulted from the previous
  // ordering. Only checked for future slots — past-slot handling is done
  // inside assertSlotIsValid with its own clearer error.
  if (start.getTime() > Date.now()) {
    const provisionalEnd = new Date(
      start.getTime() + doctor.consultationDurationMinutes * 60000
    );
    await assertNoPatientConflict({
      patientId,
      startAt: start,
      endAt: provisionalEnd,
    });
  }

  const { startAt: s, endAt: e } = await assertSlotIsValid({
    doctorId: doctor._id,
    startAt,
  });

  const reference = generateBookingReference();

  let created;
  try {
    created = await Appointment.create({
      reference,
      patient: patientId,
      doctor: doctor._id,
      clinic: doctor.clinic,
      startAt: s,
      endAt: e,
      durationMinutes: Math.round((e.getTime() - s.getTime()) / 60000),
      status: ACTIVE,
      notes: (notes || '').trim(),
      statusHistory: [{ status: ACTIVE, at: new Date(), action: 'created', by: 'patient' }],
    });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.doctor && err.keyPattern?.startAt) {
      throw new ApiError(409, 'This slot was just booked by someone else. Please choose another.');
    }
    if (err.code === 11000 && err.keyPattern?.reference) {
      throw new ApiError(500, 'Could not generate a unique booking reference. Please try again.');
    }
    throw err;
  }

  return populated(created._id);
}

async function reschedule({ patientId, appointmentId, newStartAt }) {
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new ApiError(404, 'Appointment not found.');
  }
  const appt = await Appointment.findOne({
    _id: appointmentId, patient: patientId, status: ACTIVE,
  });
  if (!appt) throw new ApiError(404, 'Appointment not found or not reschedulable.');

  const { startAt: s, endAt: e } = await assertSlotIsValid({
    doctorId: appt.doctor,
    startAt: newStartAt,
  });

  await assertNoPatientConflict({
    patientId, startAt: s, endAt: e, excludeId: appt._id,
  });

  let updated;
  try {
    updated = await Appointment.findOneAndUpdate(
      { _id: appt._id, status: ACTIVE },
      {
        $set: {
          startAt: s,
          endAt: e,
          durationMinutes: Math.round((e.getTime() - s.getTime()) / 60000),
        },
        $push: {
          statusHistory: {
            status: ACTIVE, at: new Date(), action: 'rescheduled', by: 'patient',
          },
        },
      },
      { new: true }
    );
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'That slot was just booked by someone else. Please choose another.');
    }
    throw err;
  }

  return populated(updated._id);
}

async function cancel({ patientId, appointmentId, reason }) {
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new ApiError(404, 'Appointment not found.');
  }
  const appt = await Appointment.findOneAndUpdate(
    { _id: appointmentId, patient: patientId, status: ACTIVE },
    {
      $set: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelledBy: 'patient',
        cancellationReason: (reason || '').trim(),
      },
      $push: {
        statusHistory: { status: 'cancelled', at: new Date(), action: 'cancelled', by: 'patient' },
      },
    },
    { new: true }
  );
  if (!appt) throw new ApiError(404, 'Appointment not found or already cancelled.');
  return populated(appt._id);
}

// Simple flat list — kept for backward compat (Phase 6 tests).
async function listMine(patientId) {
  const appts = await Appointment.find({ patient: patientId })
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city address')
    .sort({ startAt: -1 })
    .lean();
  const now = new Date();
  return appts.map((a) => enrich(a, now));
}

// Bucketed list for the dashboard and for `?bucket=` on /api/appointments/mine.
async function listMineBucketed(patientId, bucket = 'all') {
  const now = new Date();
  const base = { patient: patientId };

  let query;
  let sort;

  if (bucket === 'upcoming') {
    query = { ...base, status: ACTIVE, startAt: { $gt: now } };
    sort = { startAt: 1 };
  } else if (bucket === 'history') {
    query = { ...base, status: { $in: ['completed', 'cancelled'] } };
    sort = { startAt: -1 };
  } else if (bucket === 'completed') {
    query = { ...base, status: 'completed' };
    sort = { startAt: -1 };
  } else if (bucket === 'cancelled') {
    query = { ...base, status: 'cancelled' };
    sort = { startAt: -1 };
  } else {
    // 'all' or anything else
    query = base;
    sort = { startAt: -1 };
  }

  const appts = await Appointment.find(query)
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city address')
    .sort(sort)
    .lean();

  return appts.map((a) => enrich(a, now));
}

async function getMineById({ patientId, appointmentId }) {
  if (!mongoose.isValidObjectId(appointmentId)) {
    throw new ApiError(404, 'Appointment not found.');
  }
  const appt = await Appointment.findOne({ _id: appointmentId, patient: patientId })
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city address phone')
    .lean();
  if (!appt) throw new ApiError(404, 'Appointment not found.');
  return enrich(appt);
}

module.exports = {
  createBooking,
  reschedule,
  cancel,
  listMine,
  listMineBucketed,
  getMineById,
  enrich,
  _internal: { watDateStringFor, assertSlotIsValid, assertNoPatientConflict },
};
