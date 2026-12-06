// seed/seedData.js
// Fictional demo data for ClearSlot. All clinics, doctors, and people are
// invented. Do not replace with real clinic or patient details.
//
// Each doctor now carries a `schedules` array — recurring weekly time blocks.
// A doctor working Mon 09:00-13:00 and 14:00-17:00 has TWO blocks on Monday.

const clinics = [
  {
    name: 'Lekki Medical Centre',
    description:
      'A modern family clinic in the heart of Lekki Phase 1 offering general practice, paediatrics and internal medicine in a calm, unhurried setting.',
    area: 'Lekki Phase 1',
    city: 'Lagos',
    address: '24 Admiralty Way, Lekki Phase 1, Lagos',
    phone: '+234 810 000 0001',
    email: 'hello@lekki-medical.test',
    specialties: ['General Practice', 'Pediatrics', 'Internal Medicine'],
    openingHours: {
      monday:    { open: '08:00', close: '18:00', closed: false },
      tuesday:   { open: '08:00', close: '18:00', closed: false },
      wednesday: { open: '08:00', close: '18:00', closed: false },
      thursday:  { open: '08:00', close: '18:00', closed: false },
      friday:    { open: '08:00', close: '18:00', closed: false },
      saturday:  { open: '09:00', close: '14:00', closed: false },
      sunday:    { open: '00:00', close: '00:00', closed: true  },
    },
    rating: 4.6, ratingCount: 128,
  },
  {
    name: 'Ikeja Family Clinic',
    description:
      'Trusted by families across Ikeja GRA for over fifteen years. Warm, professional care with same-day appointments for children and expecting mothers.',
    area: 'Ikeja GRA',
    city: 'Lagos',
    address: '12 Oba Akran Avenue, Ikeja GRA, Lagos',
    phone: '+234 810 000 0002',
    email: 'hello@ikeja-family.test',
    specialties: ['General Practice', 'Pediatrics', 'Obstetrics & Gynaecology'],
    openingHours: {
      monday:    { open: '08:30', close: '17:30', closed: false },
      tuesday:   { open: '08:30', close: '17:30', closed: false },
      wednesday: { open: '08:30', close: '17:30', closed: false },
      thursday:  { open: '08:30', close: '17:30', closed: false },
      friday:    { open: '08:30', close: '17:30', closed: false },
      saturday:  { open: '09:00', close: '13:00', closed: false },
      sunday:    { open: '00:00', close: '00:00', closed: true  },
    },
    rating: 4.4, ratingCount: 92,
  },
  {
    name: 'Wuse Specialist Hospital',
    description:
      'A physician-led specialist practice in Wuse 2 combining internal medicine, cardiology and dermatology under one roof. Referral-based cardiology services available.',
    area: 'Wuse 2',
    city: 'Abuja',
    address: '8 Aminu Kano Crescent, Wuse 2, Abuja',
    phone: '+234 810 000 0003',
    email: 'hello@wuse-specialist.test',
    specialties: ['Internal Medicine', 'Cardiology', 'Dermatology'],
    openingHours: {
      monday:    { open: '08:00', close: '17:00', closed: false },
      tuesday:   { open: '08:00', close: '17:00', closed: false },
      wednesday: { open: '08:00', close: '17:00', closed: false },
      thursday:  { open: '08:00', close: '17:00', closed: false },
      friday:    { open: '08:00', close: '17:00', closed: false },
      saturday:  { open: '00:00', close: '00:00', closed: true  },
      sunday:    { open: '00:00', close: '00:00', closed: true  },
    },
    rating: 4.7, ratingCount: 156,
  },
  {
    name: 'Port Harcourt Wellness Clinic',
    description:
      'A friendly general practice and women’s health clinic serving GRA Phase 2 and the wider Port Harcourt area. Evening appointments available twice a week.',
    area: 'GRA Phase 2',
    city: 'Port Harcourt',
    address: '5 Evo Road, GRA Phase 2, Port Harcourt',
    phone: '+234 810 000 0004',
    email: 'hello@ph-wellness.test',
    specialties: ['General Practice', 'Obstetrics & Gynaecology'],
    openingHours: {
      monday:    { open: '09:00', close: '18:00', closed: false },
      tuesday:   { open: '09:00', close: '18:00', closed: false },
      wednesday: { open: '09:00', close: '20:00', closed: false },
      thursday:  { open: '09:00', close: '18:00', closed: false },
      friday:    { open: '09:00', close: '20:00', closed: false },
      saturday:  { open: '10:00', close: '15:00', closed: false },
      sunday:    { open: '00:00', close: '00:00', closed: true  },
    },
    rating: 4.3, ratingCount: 64,
  },
  {
    name: 'Bodija Health Hub',
    description:
      'Ibadan’s neighbourhood health hub for dermatology, cardiology and everyday general practice. Designed around quick, clear consultations and easy follow-ups.',
    area: 'Bodija',
    city: 'Ibadan',
    address: '31 Awolowo Avenue, Bodija, Ibadan',
    phone: '+234 810 000 0005',
    email: 'hello@bodija-hub.test',
    specialties: ['General Practice', 'Cardiology', 'Dermatology'],
    openingHours: {
      monday:    { open: '08:30', close: '17:00', closed: false },
      tuesday:   { open: '08:30', close: '17:00', closed: false },
      wednesday: { open: '08:30', close: '17:00', closed: false },
      thursday:  { open: '08:30', close: '17:00', closed: false },
      friday:    { open: '08:30', close: '17:00', closed: false },
      saturday:  { open: '09:00', close: '13:00', closed: false },
      sunday:    { open: '00:00', close: '00:00', closed: true  },
    },
    rating: 4.5, ratingCount: 87,
  },
];

// Helper to declare a standard Mon-Fri working pattern with a lunch break.
function weekdaysWithLunch(morningStart, morningEnd, afternoonStart, afternoonEnd) {
  const blocks = [];
  for (const wd of ['monday','tuesday','wednesday','thursday','friday']) {
    blocks.push({ weekday: wd, startTime: morningStart, endTime: morningEnd });
    blocks.push({ weekday: wd, startTime: afternoonStart, endTime: afternoonEnd });
  }
  return blocks;
}

function weekdayBlocks(wds, startTime, endTime) {
  return wds.map((wd) => ({ weekday: wd, startTime, endTime }));
}

const doctors = [
  // Lekki Medical Centre
  {
    fullName: 'Dr. Adaeze Nwosu',
    specialty: 'General Practice',
    clinicName: 'Lekki Medical Centre',
    email: 'adaeze.nwosu@lekki-medical.test',
    phone: '+234 810 100 0001',
    bio: 'Family physician with twelve years of experience caring for Lagos families, with a special interest in preventive care and health education.',
    consultationDurationMinutes: 20,
    rating: 4.8, ratingCount: 112,
    schedules: weekdaysWithLunch('09:00', '13:00', '14:00', '17:00'),
  },
  {
    fullName: 'Dr. Tunde Bakare',
    specialty: 'Pediatrics',
    clinicName: 'Lekki Medical Centre',
    email: 'tunde.bakare@lekki-medical.test',
    phone: '+234 810 100 0002',
    bio: 'Paediatrician focused on newborn care, childhood immunisations and developmental milestones. Believes in calm, child-first consultations.',
    consultationDurationMinutes: 30,
    rating: 4.7, ratingCount: 94,
    schedules: [
      ...weekdayBlocks(['monday','wednesday','friday'], '09:00', '13:00'),
      ...weekdayBlocks(['tuesday','thursday'], '15:00', '18:00'),
      { weekday: 'saturday', startTime: '09:00', endTime: '12:00' },
    ],
  },
  {
    fullName: 'Dr. Funmi Adebayo',
    specialty: 'Internal Medicine',
    clinicName: 'Lekki Medical Centre',
    email: 'funmi.adebayo@lekki-medical.test',
    phone: '+234 810 100 0003',
    bio: 'Internal medicine physician managing chronic conditions such as hypertension, diabetes and asthma for adults across Lagos Island.',
    consultationDurationMinutes: 30,
    rating: 4.6, ratingCount: 78,
    schedules: weekdayBlocks(['monday','tuesday','wednesday','thursday','friday'], '10:00', '16:00'),
  },

  // Ikeja Family Clinic
  {
    fullName: 'Dr. Emeka Okonkwo',
    specialty: 'General Practice',
    clinicName: 'Ikeja Family Clinic',
    email: 'emeka.okonkwo@ikeja-family.test',
    phone: '+234 810 100 0004',
    bio: 'General practitioner known for clear explanations and unhurried consultations. Treats adolescents and adults for everyday health concerns.',
    consultationDurationMinutes: 20,
    rating: 4.5, ratingCount: 61,
    schedules: weekdaysWithLunch('09:00', '12:30', '13:30', '17:00'),
  },
  {
    fullName: 'Dr. Ngozi Eze',
    specialty: 'Obstetrics & Gynaecology',
    clinicName: 'Ikeja Family Clinic',
    email: 'ngozi.eze@ikeja-family.test',
    phone: '+234 810 100 0005',
    bio: 'Obstetrician and gynaecologist supporting expectant mothers through pregnancy, delivery and postnatal care. Warm and reassuring.',
    consultationDurationMinutes: 45,
    rating: 4.9, ratingCount: 143,
    schedules: [
      ...weekdayBlocks(['monday','tuesday','thursday'], '09:00', '13:00'),
      ...weekdayBlocks(['wednesday','friday'], '10:00', '14:00'),
    ],
  },
  {
    fullName: 'Dr. Segun Adeyemi',
    specialty: 'Pediatrics',
    clinicName: 'Ikeja Family Clinic',
    email: 'segun.adeyemi@ikeja-family.test',
    phone: '+234 810 100 0006',
    bio: 'Paediatrician with a gentle approach and a focus on asthma, allergies and childhood nutrition.',
    consultationDurationMinutes: 30,
    rating: 4.6, ratingCount: 72,
    schedules: weekdaysWithLunch('08:30', '12:30', '13:30', '16:30'),
  },

  // Wuse Specialist Hospital
  {
    fullName: 'Dr. Fatima Abubakar',
    specialty: 'Internal Medicine',
    clinicName: 'Wuse Specialist Hospital',
    email: 'fatima.abubakar@wuse-specialist.test',
    phone: '+234 810 100 0007',
    bio: 'Consultant physician with a subspecialty interest in diabetes and thyroid disorders. Sees adults for long-term condition management.',
    consultationDurationMinutes: 30,
    rating: 4.8, ratingCount: 121,
    schedules: weekdayBlocks(['monday','tuesday','wednesday','thursday','friday'], '09:00', '15:00'),
  },
  {
    fullName: 'Dr. Chukwuemeka Obi',
    specialty: 'Cardiology',
    clinicName: 'Wuse Specialist Hospital',
    email: 'chukwuemeka.obi@wuse-specialist.test',
    phone: '+234 810 100 0008',
    bio: 'Cardiologist with over fifteen years of experience in preventive cardiology, hypertension and post-operative follow-up care.',
    consultationDurationMinutes: 45,
    rating: 4.9, ratingCount: 88,
    schedules: [
      ...weekdayBlocks(['tuesday','thursday'], '09:00', '13:00'),
      { weekday: 'wednesday', startTime: '14:00', endTime: '17:00' },
    ],
  },
  {
    fullName: 'Dr. Aisha Bello',
    specialty: 'Dermatology',
    clinicName: 'Wuse Specialist Hospital',
    email: 'aisha.bello@wuse-specialist.test',
    phone: '+234 810 100 0009',
    bio: 'Dermatologist focused on acne, eczema and pigmentation disorders in adults and adolescents. Evidence-led care.',
    consultationDurationMinutes: 30,
    rating: 4.7, ratingCount: 102,
    schedules: weekdayBlocks(['monday','wednesday','friday'], '10:00', '16:00'),
  },

  // Port Harcourt Wellness Clinic
  {
    fullName: 'Dr. Boma Ibifuro',
    specialty: 'General Practice',
    clinicName: 'Port Harcourt Wellness Clinic',
    email: 'boma.ibifuro@ph-wellness.test',
    phone: '+234 810 100 0010',
    bio: 'General practitioner serving Port Harcourt families with a focus on travel medicine, vaccinations and preventive screening.',
    consultationDurationMinutes: 20,
    rating: 4.4, ratingCount: 47,
    schedules: weekdaysWithLunch('09:00', '13:00', '14:00', '18:00'),
  },
  {
    fullName: 'Dr. Nkem Uzor',
    specialty: 'Obstetrics & Gynaecology',
    clinicName: 'Port Harcourt Wellness Clinic',
    email: 'nkem.uzor@ph-wellness.test',
    phone: '+234 810 100 0011',
    bio: 'OB-GYN providing pregnancy care, contraception advice and routine women’s health check-ups in a discreet, welcoming environment.',
    consultationDurationMinutes: 45,
    rating: 4.6, ratingCount: 58,
    schedules: [
      ...weekdayBlocks(['monday','tuesday','thursday'], '10:00', '13:00'),
      ...weekdayBlocks(['wednesday','friday'], '16:00', '20:00'),
      { weekday: 'saturday', startTime: '10:00', endTime: '14:00' },
    ],
  },

  // Bodija Health Hub
  {
    fullName: 'Dr. Yemi Adeleke',
    specialty: 'Dermatology',
    clinicName: 'Bodija Health Hub',
    email: 'yemi.adeleke@bodija-hub.test',
    phone: '+234 810 100 0012',
    bio: 'Dermatologist and skin health educator. Treats common skin conditions in all age groups, with special interest in paediatric eczema.',
    consultationDurationMinutes: 30,
    rating: 4.5, ratingCount: 66,
    schedules: weekdayBlocks(['tuesday','thursday','saturday'], '10:00', '15:00'),
  },
  {
    fullName: 'Dr. Kunle Fashola',
    specialty: 'Cardiology',
    clinicName: 'Bodija Health Hub',
    email: 'kunle.fashola@bodija-hub.test',
    phone: '+234 810 100 0013',
    bio: 'Cardiologist with a focus on heart failure management, lipid disorders and lifestyle-based prevention for adults over 40.',
    consultationDurationMinutes: 45,
    rating: 4.7, ratingCount: 74,
    schedules: weekdayBlocks(['monday','wednesday','friday'], '09:00', '14:00'),
  },
];

const clinicAdmins = [
  { fullName: 'Adeola Balogun', email: 'lekki.admin@clearslot.test', phone: '+234 810 200 0001', password: 'AdminDemo123!', clinicName: 'Lekki Medical Centre' },
  { fullName: 'Ifeoma Chukwu',  email: 'ikeja.admin@clearslot.test', phone: '+234 810 200 0002', password: 'AdminDemo123!', clinicName: 'Ikeja Family Clinic' },
  { fullName: 'Musa Danjuma',   email: 'wuse.admin@clearslot.test',  phone: '+234 810 200 0003', password: 'AdminDemo123!', clinicName: 'Wuse Specialist Hospital' },
  { fullName: 'Tari Briggs',    email: 'ph.admin@clearslot.test',    phone: '+234 810 200 0004', password: 'AdminDemo123!', clinicName: 'Port Harcourt Wellness Clinic' },
  { fullName: 'Ronke Oladipo',  email: 'bodija.admin@clearslot.test',phone: '+234 810 200 0005', password: 'AdminDemo123!', clinicName: 'Bodija Health Hub' },
];

const demoPatients = [
  {
    fullName: 'Chiamaka Okeke',
    email: 'demo.patient@clearslot.test',
    phone: '+234 810 300 0001',
    password: 'PatientDemo123!',
    dateOfBirth: new Date('1992-04-18'),
  },
];

const superAdmins = [
  {
    fullName: 'System Admin',
    email: 'superadmin@clearslot.test',
    phone: '+234 810 000 0000',
    password: 'SuperAdmin123!',
  }
];

module.exports = { clinics, doctors, clinicAdmins, demoPatients, superAdmins };

// Sample appointments for the demo patient. These are created by runSeed.js
// using relative dates so they stay relevant whenever the seed is re-run.
//
// `daysFromToday` is adjusted forward or back to land on a working day for
// the specified doctor. `timeWAT` is chosen to fall inside that doctor's
// schedule so the "confirmed" record represents a real occupied slot.
const sampleAppointments = [
  {
    patientEmail: 'demo.patient@clearslot.test',
    doctorEmail: 'adaeze.nwosu@lekki-medical.test',
    direction: 'next',
    approxDaysFromToday: 7,
    timeWAT: '10:00',
    status: 'confirmed',
    notes: 'First visit — please allow extra time.',
  },
  {
    patientEmail: 'demo.patient@clearslot.test',
    doctorEmail: 'adaeze.nwosu@lekki-medical.test',
    direction: 'prev',
    approxDaysFromToday: 14,
    timeWAT: '11:00',
    status: 'completed',
    notes: '',
  },
  {
    patientEmail: 'demo.patient@clearslot.test',
    doctorEmail: 'tunde.bakare@lekki-medical.test',
    direction: 'prev',
    approxDaysFromToday: 7,
    timeWAT: '09:30',
    status: 'cancelled',
    notes: 'Cancelled due to travel.',
  },
];

module.exports.sampleAppointments = sampleAppointments;

