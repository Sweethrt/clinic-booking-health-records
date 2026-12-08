const mongoose = require('mongoose');
const Clinic = require('../models/Clinic');
const Doctor = require('../models/Doctor');
const ApiError = require('../utils/apiError');

async function listClinics() {
  return Clinic.find().sort({ name: 1 }).lean();
}

async function createClinic(data) {
  // Default opening hours if not provided
  const defaultHours = {
    monday: { open: '09:00', close: '17:00' }, tuesday: { open: '09:00', close: '17:00' },
    wednesday: { open: '09:00', close: '17:00' }, thursday: { open: '09:00', close: '17:00' },
    friday: { open: '09:00', close: '17:00' }, saturday: { open: '09:00', close: '13:00' },
    sunday: { closed: true }
  };
  
  return Clinic.create({
    ...data,
    openingHours: data.openingHours || defaultHours
  });
}

async function updateClinic(id, data) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Clinic not found.');
  
  const clinic = await Clinic.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!clinic) throw new ApiError(404, 'Clinic not found.');
  return clinic;
}

async function toggleSuspend(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Clinic not found.');
  const clinic = await Clinic.findById(id);
  if (!clinic) throw new ApiError(404, 'Clinic not found.');
  
  clinic.isActive = !clinic.isActive;
  await clinic.save();
  return clinic;
}

async function deleteClinic(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Clinic not found.');
  
  // Safety check: Prevent deletion if the clinic still has doctors
  const doctorCount = await Doctor.countDocuments({ clinic: id });
  if (doctorCount > 0) {
    throw new ApiError(409, `Cannot delete clinic: It still has ${doctorCount} doctor(s) assigned. Suspend it instead, or reassign the doctors first.`);
  }
  
  await Clinic.findByIdAndDelete(id);
  return { message: 'Clinic deleted.' };
}

module.exports = { listClinics, createClinic, updateClinic, toggleSuspend, deleteClinic };
