const request = require('supertest');
const app = require('../app');
const Clinic = require('../models/Clinic');
const Doctor = require('../models/Doctor');

describe('Admin Security & Authorization', () => {
  let adminCookie;
  let patientCookie;
  let clinicId;
  let doctorId;

  beforeAll(async () => {
    // 1. Create Clinic
    const clinic = await Clinic.create({
      name: 'Admin Test Clinic', description: 'Admin test description', area: 'Area', city: 'Lagos', address: '123', phone: '123', email: 'a@a.com',
      specialties: ['General Practice'],
      openingHours: { monday: { open: '09:00', close: '17:00' } }
    });
    clinicId = clinic._id;

    // 2. Create Doctor
    const doctor = await Doctor.create({ fullName: 'Dr. Admin Test', specialty: 'General Practice', clinic: clinicId });
    doctorId = doctor._id;

    // 3. Create Admin User
    const adminData = { fullName: 'Admin', email: 'admin@test.com', phone: '08033334444', password: 'Password123!', clinic: clinicId };
    // Note: We have to inject directly into DB because the register route hardcodes role: 'patient'
    const User = require('../models/User');
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash(adminData.password, 10);
    await User.create({ ...adminData, passwordHash: hash, role: 'clinic_admin' });
    
    const loginRes = await request(app).post('/api/auth/login').send({ email: adminData.email, password: adminData.password });
    adminCookie = loginRes.headers['set-cookie'][0];

    // 4. Create Patient User
    const patRes = await request(app).post('/api/auth/register').send({ fullName: 'Pat', email: 'pat@test.com', phone: '08044445555', password: 'Password123!' });
    const patLogin = await request(app).post('/api/auth/login').send({ email: 'pat@test.com', password: 'Password123!' });
    patientCookie = patLogin.headers['set-cookie'][0];
  });

  it('should block patient from accessing admin routes', async () => {
    const res = await request(app).get('/api/admin/stats').set('Cookie', patientCookie);
    expect(res.statusCode).toEqual(403);
  });

  it('should allow admin to fetch stats and doctors', async () => {
    const res = await request(app).get('/api/admin/doctors').set('Cookie', adminCookie);
    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body.data)).toBeTruthy();
  });

  it('should allow admin to verify a doctor', async () => {
    const res = await request(app)
      .patch(`/api/admin/doctors/${doctorId}/verify`)
      .set('Cookie', adminCookie);
    
    expect(res.statusCode).toEqual(200);
    expect(res.body.doctor.isVerified).toEqual(true);
  });
});

