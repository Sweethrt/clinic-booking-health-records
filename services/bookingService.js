// services/bookingService.js

const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const ApiError = require('../utils/apiError');
const { generateBookingReference } = require('../utils/reference');
const { getDoctorAvailability } = require('./scheduleService');
const { broadcast } = require('../utils/sseManager'); // <-- NEW
const {
  formatWATTime, formatWATFriendlyDate, computeCountdown,
} = require('../utils/timeUtils');

const ACTIVE = 'confirmed';

async function populated(id) {
  return Appointment.findById(id)
    .populate('patient', 'fullName email phone')
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city address phone')
    .lean();
}

function enrich(appt, nowUtc = new Date()) {
  const start = appt.startAt instanceof Date ? appt.startAt : new Date(appt.startAt);
  const end = appt.endAt instanceof Date ? appt.endAt : new Date(appt.endAt);
  const result = {
    ...appt,
    displayStart: formatWATTime(start),
    displayEnd: formatWATTime(end),
    displayDate: formatWATFriendlyDate(start),
    countdown: computeCountdown(start, nowUtc),
  };
  if (result.adminNotes && result.adminNotes.author) {
    delete result.adminNotes.author;
  }
  return result;
}

async function assertSlotIsValid({ doctorId, startAt }) {
  const start = new Date(startAt);
  if (Number.isNaN(start.getTime())) throw new ApiError(422, 'startAt must be a valid ISO date.');
  if (start.getTime() <= Date.now()) throw new ApiError(422, 'Cannot book a slot in the past.');
  const dateStr = watDateStringFor(start);
  const availability = await getDoctorAvailability({ doctorId, fromDateStr: dateStr, days: 1 });
  const slot = availability.days[0].slots.find((s) => s.startAt === start.toISOString());
  if (!slot) throw new ApiError(409, 'This slot is no longer available.');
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
    patient: patientId, status: ACTIVE,
    startAt: { $lt: endAt }, endAt: { $gt: startAt },
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  };
  const conflict = await Appointment.findOne(query).select('reference startAt endAt').lean();
  if (conflict) {
    throw new ApiError(409, `You already have an appointment at that time (ref ${conflict.reference}).`);
  }
}

async function createBooking({ patientId, doctorId, startAt, notes }) {
  if (!mongoose.isValidObjectId(doctorId)) throw new ApiError(404, 'Doctor not found.');
  const doctor = await Doctor.findOne({ _id: doctorId, isActive: true }).lean();
  if (!doctor) throw new ApiError(404, 'Doctor not found.');

  const start = new Date(startAt);
  if (Number.isNaN(start.getTime())) throw new ApiError(422, 'startAt must be a valid ISO date.');

  if (start.getTime() > Date.now()) {
    const provisionalEnd = new Date(start.getTime() + doctor.consultationDurationMinutes * 60000);
    await assertNoPatientConflict({ patientId, startAt: start, endAt: provisionalEnd });
  }

  const { startAt: s, endAt: e } = await assertSlotIsValid({ doctorId: doctor._id, startAt });
  const reference = generateBookingReference();

  let created;
  try {
    created = await Appointment.create({
      reference, patient: patientId, doctor: doctor._id, clinic: doctor.clinic,
      startAt: s, endAt: e,
      durationMinutes: Math.round((e.getTime() - s.getTime()) / 60000),
      status: ACTIVE, notes: (notes || '').trim(),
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

  // BROADCAST: Tell all connected clients this slot is taken
  broadcast('slot_booked', { doctorId: doctor._id, startAt: s.toISOString() });

  return populated(created._id);
}

async function reschedule({ patientId, appointmentId, newStartAt }) {
  if (!mongoose.isValidObjectId(appointmentId)) throw new ApiError(404, 'Appointment not found.');
  const appt = await Appointment.findOne({ _id: appointmentId, patient: patientId, status: ACTIVE });
  if (!appt) throw new ApiError(404, 'Appointment not found or not reschedulable.');

  const oldStartAt = appt.startAt;
  const { startAt: s, endAt: e } = await assertSlotIsValid({ doctorId: appt.doctor, startAt: newStartAt });
  await assertNoPatientConflict({ patientId, startAt: s, endAt: e, excludeId: appt._id });

  let updated;
  try {
    updated = await Appointment.findOneAndUpdate(
      { _id: appt._id, status: ACTIVE },
      {
        $set: { startAt: s, endAt: e, durationMinutes: Math.round((e.getTime() - s.getTime()) / 60000) },
        $push: { statusHistory: { status: ACTIVE, at: new Date(), action: 'rescheduled', by: 'patient' } },
      },
      { new: true }
    );
  } catch (err) {
    if (err.code === 11000) throw new ApiError(409, 'That slot was just booked by someone else. Please choose another.');
    throw err;
  }

  // BROADCAST: Old slot is open, new slot is taken
  broadcast('slot_booked', { doctorId: appt.doctor, startAt: s.toISOString() });
  broadcast('slot_freed', { doctorId: appt.doctor, startAt: oldStartAt.toISOString() });

  return populated(updated._id);
}

async function cancel({ patientId, appointmentId, reason }) {
  if (!mongoose.isValidObjectId(appointmentId)) throw new ApiError(404, 'Appointment not found.');
  const appt = await Appointment.findOneAndUpdate(
    { _id: appointmentId, patient: patientId, status: ACTIVE },
    {
      $set: { status: 'cancelled', cancelledAt: new Date(), cancelledBy: 'patient', cancellationReason: (reason || '').trim() },
      $push: { statusHistory: { status: 'cancelled', at: new Date(), action: 'cancelled', by: 'patient' } },
    },
    { new: true }
  );
  if (!appt) throw new ApiError(404, 'Appointment not found or already cancelled.');

  // BROADCAST: Slot is open again
  broadcast('slot_freed', { doctorId: appt.doctor, startAt: appt.startAt.toISOString() });

  return populated(appt._id);
}

async function listMine(patientId) {
  const appts = await Appointment.find({ patient: patientId })
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city address')
    .sort({ startAt: -1 }).lean();
  const now = new Date();
  return appts.map((a) => enrich(a, now));
}

async function listMineBucketed(patientId, bucket = 'all') {
  const now = new Date();
  const base = { patient: patientId };
  let query, sort;

  if (bucket === 'upcoming') { query = { ...base, status: ACTIVE, startAt: { $gt: now } }; sort = { startAt: 1 }; }
  else if (bucket === 'history') { query = { ...base, status: { $in: ['completed', 'cancelled'] } }; sort = { startAt: -1 }; }
  else if (bucket === 'completed') { query = { ...base, status: 'completed' }; sort = { startAt: -1 }; }
  else if (bucket === 'cancelled') { query = { ...base, status: 'cancelled' }; sort = { startAt: -1 }; }
  else { query = base; sort = { startAt: -1 }; }

  const appts = await Appointment.find(query)
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city address')
    .sort(sort).lean();
  return appts.map((a) => enrich(a, now));
}

async function getByReference(reference) {
  const appt = await Appointment.findOne({ reference: reference.toUpperCase() })
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city address')
    .populate('patient', 'fullName')
    .lean();
    
  if (!appt) throw new ApiError(404, 'No appointment found with that reference.');
  return enrich(appt);
}

async function getMineById({ patientId, appointmentId }) {
  if (!mongoose.isValidObjectId(appointmentId)) throw new ApiError(404, 'Appointment not found.');
  const appt = await Appointment.findOne({ _id: appointmentId, patient: patientId })
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city address phone')
    .lean();
  if (!appt) throw new ApiError(404, 'Appointment not found.');
  return enrich(appt);
}

module.exports = {
  createBooking, reschedule, cancel, listMine, listMineBucketed, getMineById, getByReference, enrich,
  _internal: { watDateStringFor, assertSlotIsValid, assertNoPatientConflict },
};

