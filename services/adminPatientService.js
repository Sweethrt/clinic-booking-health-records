// services/adminPatientService.js
// Aggregates patient data for the clinic's CRM view.

const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');

async function listClinicPatients(adminClinicId, { q } = {}) {
  const matchStage = { clinic: new mongoose.Types.ObjectId(adminClinicId) };

  const pipeline = [
    { $match: matchStage },
    {
      $group: {
        _id: '$patient',
        totalVisits: { $sum: 1 },
        lastVisit: { $max: '$startAt' },
        firstVisit: { $min: '$startAt' },
      }
    },
    { $sort: { lastVisit: -1 } },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'patient'
      }
    },
    { $unwind: '$patient' }
  ];

  // If there is a search query, filter by name or email after the lookup
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    pipeline.push({
      $match: {
        $or: [
          { 'patient.fullName': rx },
          { 'patient.email': rx }
        ]
      }
    });
  }

  const results = await Appointment.aggregate(pipeline);

  return results.map(r => ({
    id: r.patient._id,
    fullName: r.patient.fullName,
    email: r.patient.email,
    phone: r.patient.phone,
    totalVisits: r.totalVisits,
    lastVisit: r.lastVisit,
    firstVisit: r.firstVisit
  }));
}

module.exports = { listClinicPatients };
