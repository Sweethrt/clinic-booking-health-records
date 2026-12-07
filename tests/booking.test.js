const request = require('supertest');
const app = require('../app');
const Doctor = require('../models/Doctor');
const Clinic = require('../models/Clinic');
const Schedule = require('../models/Schedule');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

describe('Booking Engine', () => {
  let patientCookie;
  let doctorId;
  let validStartAt;

  beforeAll(async () => {
    // 1. Create a test patient and log in
    const patientData = {
      fullName: 'Booking Patient', email: 'book@example.com', phone: '08011112222', password: 'Password123!'
    };
    await request(app).post('/api/auth/register').send(patientData);
    const loginRes = await request(app).post('/api/auth/login').send({ email: patientData.email, password: patientData.password });
    patientCookie = loginRes.headers['set-cookie'][0];

    // 2. Create a dummy clinic and doctor
    const clinic = await Clinic.create({
      name: 'Test Clinic', description: 'Test description', area: 'Test Area', city: 'Lagos', address: '123 Test', phone: '123', email: 'test@test.com',
      specialties: ['General Practice'],
      openingHours: { monday: { open: '09:00', close: '17:00' } }
    });
    
    const doctor = await Doctor.create({
      fullName: 'Dr. Test', specialty: 'General Practice', clinic: clinic._id, consultationDurationMinutes: 30
    });
    doctorId = doctor._id;

    // 3. Create a schedule for tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dow = tomorrow.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    
    await Schedule.create({
      doctor: doctorId, clinic: clinic._id, weekday: dow, startTime: '09:00', endTime: '10:00'
    });

    // 4. Calculate the exact UTC ISO string for tomorrow at 09:00 WAT (08:00 UTC)
    const dateStr = tomorrow.toISOString().split('T')[0];
    validStartAt = new Date(`${dateStr}T09:00:00+01:00`).toISOString();
  });

  it('should successfully book an available slot', async () => {
    const res = await request(app)
      .post('/api/appointments')
      .set('Cookie', patientCookie)
      .send({ doctorId, startAt: validStartAt });
    
    expect(res.statusCode).toEqual(201);
    expect(res.body.appointment.reference).toMatch(/^CS-[A-Z0-9]{8}$/);
  });

  it('should prevent a patient from double-booking the same time', async () => {
    // Try to book again
    const res = await request(app).post('/api/appointments').set('Cookie', patientCookie).send({ doctorId, startAt: validStartAt });
    
    expect(res.statusCode).toEqual(409);
    expect(res.body.message).toMatch(/already have an appointment/);
  });

  it('should prevent two patients from booking the same slot at the exact same moment (Race Condition)', async () => {
    // 1. Create a second patient directly in DB to avoid login overhead
    const passwordHash = await bcrypt.hash('Password123!', 10);
    await User.create({
      fullName: 'Second Patient', email: 'p2@example.com', phone: '08022223333', passwordHash, role: 'patient'
    });
    
    const loginRes2 = await request(app).post('/api/auth/login').send({ email: 'p2@example.com', password: 'Password123!' });
    const patient2Cookie = loginRes2.headers['set-cookie'][0];

    // 2. Calculate a NEW available time (09:30 WAT) so we don't conflict with previous tests
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];
    const raceStartAt = new Date(`${dateStr}T09:30:00+01:00`).toISOString();

    // 3. Fire two booking requests simultaneously for the NEW slot
    const [res1, res2] = await Promise.all([
      request(app).post('/api/appointments').set('Cookie', patientCookie).send({ doctorId, startAt: raceStartAt }),
      request(app).post('/api/appointments').set('Cookie', patient2Cookie).send({ doctorId, startAt: raceStartAt })
    ]);

    // 4. Assert exactly one succeeded and one failed with 409
    const statuses = [res1.statusCode, res2.statusCode].sort();
    expect(statuses).toEqual([201, 409]);
  });
});

