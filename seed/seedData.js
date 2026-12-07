// seed/seedData.js — Curated data for the live demo.

const clinics = [
  {
    name: 'Lekki Medical Centre',
    description: 'A modern family clinic in the heart of Lekki Phase 1 offering general practice, paediatrics and internal medicine in a calm, unhurried setting.',
    area: 'Lekki Phase 1', city: 'Lagos', address: '24 Admiralty Way, Lekki Phase 1, Lagos',
    phone: '+234 810 000 0001', email: 'hello@lekki-medical.test',
    specialties: ['General Practice', 'Pediatrics', 'Internal Medicine'],
    openingHours: {
      monday: { open: '08:00', close: '18:00' }, tuesday: { open: '08:00', close: '18:00' },
      wednesday: { open: '08:00', close: '18:00' }, thursday: { open: '08:00', close: '18:00' },
      friday: { open: '08:00', close: '18:00' }, saturday: { open: '09:00', close: '14:00' },
      sunday: { closed: true }
    },
    rating: 4.6, ratingCount: 128,
  },
  {
    name: 'Ikeja Family Clinic',
    description: 'Trusted by families across Ikeja GRA for over fifteen years. Warm, professional care with same-day appointments for children and expecting mothers.',
    area: 'Ikeja GRA', city: 'Lagos', address: '12 Oba Akran Avenue, Ikeja GRA, Lagos',
    phone: '+234 810 000 0002', email: 'hello@ikeja-family.test',
    specialties: ['General Practice', 'Pediatrics', 'Obstetrics & Gynaecology'],
    openingHours: {
      monday: { open: '08:30', close: '17:30' }, tuesday: { open: '08:30', close: '17:30' },
      wednesday: { open: '08:30', close: '17:30' }, thursday: { open: '08:30', close: '17:30' },
      friday: { open: '08:30', close: '17:30' }, saturday: { open: '09:00', close: '13:00' },
      sunday: { closed: true }
    },
    rating: 4.4, ratingCount: 92,
  },
  {
    name: 'Wuse Specialist Hospital',
    description: 'A physician-led specialist practice in Wuse 2 combining internal medicine, cardiology and dermatology under one roof. Referral-based cardiology services available.',
    area: 'Wuse 2', city: 'Abuja', address: '8 Aminu Kano Crescent, Wuse 2, Abuja',
    phone: '+234 810 000 0003', email: 'hello@wuse-specialist.test',
    specialties: ['Internal Medicine', 'Cardiology', 'Dermatology'],
    openingHours: {
      monday: { open: '08:00', close: '17:00' }, tuesday: { open: '08:00', close: '17:00' },
      wednesday: { open: '08:00', close: '17:00' }, thursday: { open: '08:00', close: '17:00' },
      friday: { open: '08:00', close: '17:00' }, saturday: { closed: true }, sunday: { closed: true }
    },
    rating: 4.7, ratingCount: 156,
  },
  {
    name: 'Port Harcourt Wellness Clinic',
    description: 'A friendly general practice and women’s health clinic serving GRA Phase 2 and the wider Port Harcourt area. Evening appointments available twice a week.',
    area: 'GRA Phase 2', city: 'Port Harcourt', address: '5 Evo Road, GRA Phase 2, Port Harcourt',
    phone: '+234 810 000 0004', email: 'hello@ph-wellness.test',
    specialties: ['General Practice', 'Obstetrics & Gynaecology'],
    openingHours: {
      monday: { open: '09:00', close: '18:00' }, tuesday: { open: '09:00', close: '18:00' },
      wednesday: { open: '09:00', close: '20:00' }, thursday: { open: '09:00', close: '18:00' },
      friday: { open: '09:00', close: '20:00' }, saturday: { open: '10:00', close: '15:00' },
      sunday: { closed: true }
    },
    rating: 4.3, ratingCount: 64,
  },
  {
    name: 'Bodija Health Hub',
    description: 'Ibadan’s neighbourhood health hub for dermatology, cardiology and everyday general practice. Designed around quick, clear consultations and easy follow-ups.',
    area: 'Bodija', city: 'Ibadan', address: '31 Awolowo Avenue, Bodija, Ibadan',
    phone: '+234 810 000 0005', email: 'hello@bodija-hub.test',
    specialties: ['General Practice', 'Cardiology', 'Dermatology'],
    openingHours: {
      monday: { open: '08:30', close: '17:00' }, tuesday: { open: '08:30', close: '17:00' },
      wednesday: { open: '08:30', close: '17:00' }, thursday: { open: '08:30', close: '17:00' },
      friday: { open: '08:30', close: '17:00' }, saturday: { open: '09:00', close: '13:00' },
      sunday: { closed: true }
    },
    rating: 4.5, ratingCount: 87,
  },
];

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
  {
    fullName: 'Dr. Adaeze Nwosu', specialty: 'General Practice', clinicName: 'Lekki Medical Centre',
    email: 'adaeze.nwosu@lekki-medical.test', phone: '+234 810 100 0001',
    bio: 'Family physician with twelve years of experience caring for Lagos families, with a special interest in preventive care.',
    consultationDurationMinutes: 20, rating: 4.8, ratingCount: 112, isVerified: true,
    schedules: weekdaysWithLunch('09:00', '13:00', '14:00', '17:00'),
  },
  {
    fullName: 'Dr. Tunde Bakare', specialty: 'Pediatrics', clinicName: 'Lekki Medical Centre',
    email: 'tunde.bakare@lekki-medical.test', phone: '+234 810 100 0002',
    bio: 'Paediatrician focused on newborn care, childhood immunisations and developmental milestones.',
    consultationDurationMinutes: 30, rating: 4.7, ratingCount: 94, isVerified: true,
    schedules: [
      ...weekdayBlocks(['monday','wednesday','friday'], '09:00', '13:00'),
      ...weekdayBlocks(['tuesday','thursday'], '15:00', '18:00'),
      { weekday: 'saturday', startTime: '09:00', endTime: '12:00' },
    ],
  },
  {
    fullName: 'Dr. Funmi Adebayo', specialty: 'Internal Medicine', clinicName: 'Lekki Medical Centre',
    email: 'funmi.adebayo@lekki-medical.test', phone: '+234 810 100 0003',
    bio: 'Internal medicine physician managing chronic conditions such as hypertension and diabetes.',
    consultationDurationMinutes: 30, rating: 4.6, ratingCount: 78, isVerified: false, // Unverified to demo admin toggle
    schedules: weekdayBlocks(['monday','tuesday','wednesday','thursday','friday'], '10:00', '16:00'),
  },
  {
    fullName: 'Dr. Emeka Okonkwo', specialty: 'General Practice', clinicName: 'Ikeja Family Clinic',
    email: 'emeka.okonkwo@ikeja-family.test', phone: '+234 810 100 0004',
    bio: 'General practitioner known for clear explanations and unhurried consultations.',
    consultationDurationMinutes: 20, rating: 4.5, ratingCount: 61, isVerified: true,
    schedules: weekdaysWithLunch('09:00', '12:30', '13:30', '17:00'),
  },
  {
    fullName: 'Dr. Ngozi Eze', specialty: 'Obstetrics & Gynaecology', clinicName: 'Ikeja Family Clinic',
    email: 'ngozi.eze@ikeja-family.test', phone: '+234 810 100 0005',
    bio: 'Obstetrician and gynaecologist supporting expectant mothers through pregnancy and delivery.',
    consultationDurationMinutes: 45, rating: 4.9, ratingCount: 143, isVerified: true,
    schedules: [
      ...weekdayBlocks(['monday','tuesday','thursday'], '09:00', '13:00'),
      ...weekdayBlocks(['wednesday','friday'], '10:00', '14:00'),
    ],
  },
  {
    fullName: 'Dr. Segun Adeyemi', specialty: 'Pediatrics', clinicName: 'Ikeja Family Clinic',
    email: 'segun.adeyemi@ikeja-family.test', phone: '+234 810 100 0006',
    bio: 'Paediatrician with a gentle approach and a focus on asthma, allergies and nutrition.',
    consultationDurationMinutes: 30, rating: 4.6, ratingCount: 72, isVerified: false,
    schedules: weekdaysWithLunch('08:30', '12:30', '13:30', '16:30'),
  },
  {
    fullName: 'Dr. Fatima Abubakar', specialty: 'Internal Medicine', clinicName: 'Wuse Specialist Hospital',
    email: 'fatima.abubakar@wuse-specialist.test', phone: '+234 810 100 0007',
    bio: 'Consultant physician with a subspecialty interest in diabetes and thyroid disorders.',
    consultationDurationMinutes: 30, rating: 4.8, ratingCount: 121, isVerified: true,
    schedules: weekdayBlocks(['monday','tuesday','wednesday','thursday','friday'], '09:00', '15:00'),
  },
  {
    fullName: 'Dr. Chukwuemeka Obi', specialty: 'Cardiology', clinicName: 'Wuse Specialist Hospital',
    email: 'chukwuemeka.obi@wuse-specialist.test', phone: '+234 810 100 0008',
    bio: 'Cardiologist with over fifteen years of experience in preventive cardiology and hypertension.',
    consultationDurationMinutes: 45, rating: 4.9, ratingCount: 88, isVerified: true,
    schedules: [
      ...weekdayBlocks(['tuesday','thursday'], '09:00', '13:00'),
      { weekday: 'wednesday', startTime: '14:00', endTime: '17:00' },
    ],
  },
  {
    fullName: 'Dr. Aisha Bello', specialty: 'Dermatology', clinicName: 'Wuse Specialist Hospital',
    email: 'aisha.bello@wuse-specialist.test', phone: '+234 810 100 0009',
    bio: 'Dermatologist focused on acne, eczema and pigmentation disorders.',
    consultationDurationMinutes: 30, rating: 4.7, ratingCount: 102, isVerified: false,
    schedules: weekdayBlocks(['monday','wednesday','friday'], '10:00', '16:00'),
  },
  {
    fullName: 'Dr. Boma Ibifuro', specialty: 'General Practice', clinicName: 'Port Harcourt Wellness Clinic',
    email: 'boma.ibifuro@ph-wellness.test', phone: '+234 810 100 0010',
    bio: 'General practitioner serving Port Harcourt families with a focus on travel medicine.',
    consultationDurationMinutes: 20, rating: 4.4, ratingCount: 47, isVerified: true,
    schedules: weekdaysWithLunch('09:00', '13:00', '14:00', '18:00'),
  },
  {
    fullName: 'Dr. Nkem Uzor', specialty: 'Obstetrics & Gynaecology', clinicName: 'Port Harcourt Wellness Clinic',
    email: 'nkem.uzor@ph-wellness.test', phone: '+234 810 100 0011',
    bio: 'OB-GYN providing pregnancy care, contraception advice and routine women’s health check-ups.',
    consultationDurationMinutes: 45, rating: 4.6, ratingCount: 58, isVerified: true,
    schedules: [
      ...weekdayBlocks(['monday','tuesday','thursday'], '10:00', '13:00'),
      ...weekdayBlocks(['wednesday','friday'], '16:00', '20:00'),
    ],
  },
  {
    fullName: 'Dr. Yemi Adeleke', specialty: 'Dermatology', clinicName: 'Bodija Health Hub',
    email: 'yemi.adeleke@bodija-hub.test', phone: '+234 810 100 0012',
    bio: 'Dermatologist and skin health educator with special interest in paediatric eczema.',
    consultationDurationMinutes: 30, rating: 4.5, ratingCount: 66, isVerified: false,
    schedules: weekdayBlocks(['tuesday','thursday','saturday'], '10:00', '15:00'),
  },
  {
    fullName: 'Dr. Kunle Fashola', specialty: 'Cardiology', clinicName: 'Bodija Health Hub',
    email: 'kunle.fashola@bodija-hub.test', phone: '+234 810 100 0013',
    bio: 'Cardiologist with a focus on heart failure management and lifestyle-based prevention.',
    consultationDurationMinutes: 45, rating: 4.7, ratingCount: 74, isVerified: true,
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
    fullName: 'Chiamaka Okeke', email: 'demo.patient@clearslot.test', phone: '+234 810 300 0001',
    password: 'PatientDemo123!', dateOfBirth: new Date('1992-04-18'),
  },
];

// Perfect mix of appointments for the demo patient
const sampleAppointments = [
  {
    patientEmail: 'demo.patient@clearslot.test', doctorEmail: 'adaeze.nwosu@lekki-medical.test',
    direction: 'next', approxDaysFromToday: 3, timeWAT: '10:00', status: 'confirmed', notes: 'Routine check-up.'
  },
  {
    patientEmail: 'demo.patient@clearslot.test', doctorEmail: 'adaeze.nwosu@lekki-medical.test',
    direction: 'prev', approxDaysFromToday: 14, timeWAT: '11:00', status: 'completed', notes: 'Felt unwell.'
  },
  {
    patientEmail: 'demo.patient@clearslot.test', doctorEmail: 'tunde.bakare@lekki-medical.test',
    direction: 'prev', approxDaysFromToday: 30, timeWAT: '09:30', status: 'cancelled', notes: 'Changed plans.'
  },
];

// For the Admin inbox and reviews demo
const sampleMessages = [
  { name: 'John Doe', email: 'john@example.com', subject: 'Inquiry about pediatric services', message: 'Hello, do you have a pediatrician available on weekends?' },
  { name: 'Mary Smith', email: 'mary@example.com', subject: 'Rescheduling request', message: 'I need to move my appointment next week. Please contact me.' }
];

const sampleReviews = [
  { patientEmail: 'demo.patient@clearslot.test', doctorEmail: 'adaeze.nwosu@lekki-medical.test', rating: 5, text: 'Dr. Adaeze was incredibly thorough and kind. Highly recommend!', isApproved: true },
  { patientEmail: 'demo.patient@clearslot.test', doctorEmail: 'tunde.bakare@lekki-medical.test', rating: 4, text: 'Great with my daughter, very patient.', isApproved: false } // Pending for demo
];

module.exports = { clinics, doctors, clinicAdmins, demoPatients, sampleAppointments, sampleMessages, sampleReviews };
