// services/bookingService.js
// All booking logic lives here — create, reschedule, cancel, list.
// Controllers stay thin.

const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const ApiError = require('../utils/apiError');
const { generateBookingReference } = require('../utils/reference');
const { getDoctorAvailability } = require('./scheduleService');

const ACTIVE = 'confirmed';

// Full populated shape returned to clients after any write.
async function populated(id) {
  return Appointment.findById(id)
    .populate('patient', 'fullName email phone')
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city address phone')
    .lean();
}

// Verify a startAt/endAt pair corresponds to an actual bookable slot for
// this doctor. Reuses Phase 5's availability computation so the client
// cannot "invent" a slot by guessing a timestamp.
async function assertSlotIsValid({ doctorId, startAt, endAt }) {
  const start = new Date(startAt);
  if (Number.isNaN(start.getTime())) {
    throw new ApiError(422, 'startAt must be a valid ISO date.');
  }
  if (start.getTime() <= Date.now()) {
    throw new ApiError(422, 'Cannot book a slot in the past.');
  }

  // Query availability for the single WAT date containing startAt.
  // Using WAT date string avoids a timezone boundary bug.
  const dateStr = watDateStringFor(start);
  const availability = await getDoctorAvailability({
    doctorId,
    fromDateStr: dateStr,
    days: 1,
  });

  const day = availability.days[0];
  const slot = day.slots.find((s) => s.startAt === start.toISOString());
  if (!slot) {
    throw new ApiError(409, 'This slot is no longer available.');
  }

  // Trust the computed endAt from the schedule, not what the client sent.
  return { startAt: new Date(slot.startAt), endAt: new Date(slot.endAt) };
}

// Convert a UTC Date into "YYYY-MM-DD" for the WAT calendar day it belongs to.
function watDateStringFor(date) {
  const wat = new Date(date.getTime() + 60 * 60 * 1000);
  const y = wat.getUTCFullYear();
  const m = String(wat.getUTCMonth() + 1).padStart(2, '0');
  const d = String(wat.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Patient conflict check: same patient, overlapping active appointment.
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

  const { startAt: s, endAt: e } = await assertSlotIsValid({
    doctorId: doctor._id,
    startAt,
  });

  await assertNoPatientConflict({ patientId, startAt: s, endAt: e });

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
    // Two concurrent bookings for the same slot. The storage engine rejected
    // the second one via the unique partial index. That is the ONLY way
    // this error can occur — every other check above passed.
    if (err.code === 11000 && err.keyPattern?.doctor && err.keyPattern?.startAt) {
      throw new ApiError(409, 'This slot was just booked by someone else. Please choose another.');
    }
    // Reference collision — astronomically unlikely but handled for completeness.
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
    _id: appointmentId,
    patient: patientId,
    status: ACTIVE,
  });
  if (!appt) throw new ApiError(404, 'Appointment not found or not reschedulable.');

  const { startAt: s, endAt: e } = await assertSlotIsValid({
    doctorId: appt.doctor,
    startAt: newStartAt,
  });

  await assertNoPatientConflict({
    patientId,
    startAt: s,
    endAt: e,
    excludeId: appt._id,
  });

  let updated;
  try {
    // Atomic single-document update:
    //   • Old (doctor, oldStartAt, 'confirmed') index entry disappears → slot freed
    //   • New (doctor, newStartAt, 'confirmed') index entry created → or collision
    // If it collides, MongoDB rolls back the whole update; the appointment
    // stays on its original slot. No transaction needed — this is the
    // per-document atomicity guarantee.
    updated = await Appointment.findOneAndUpdate(
      { _id: appt._id, status: ACTIVE },
      {
        $set: {
          startAt: s,
          endAt: e,
          durationMinutes: Math.round((e.getTime() - s.getTime()) / 60000),
        },
        $push: {
          statusHistory: { status: ACTIVE, at: new Date(), action: 'rescheduled', by: 'patient' },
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
  // Cancelling drops the document out of the partial unique index, freeing
  // the slot immediately for re-booking. No separate "release" step needed.
  return populated(appt._id);
}

async function listMine(patientId) {
  return Appointment.find({ patient: patientId })
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city address')
    .sort({ startAt: -1 })
    .lean();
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
  return appt;
}

module.exports = {
  createBooking,
  reschedule,
  cancel,
  listMine,
  getMineById,
  _internal: { watDateStringFor, assertSlotIsValid },
};
