const request = require('supertest');
const app = require('../app');

describe('Authentication', () => {
  const validUser = {
    fullName: 'Test Patient',
    email: 'test@example.com',
    phone: '+234 800 000 0000',
    password: 'Password123!',
  };

  it('should register a new patient', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.statusCode).toEqual(201);
    expect(res.body.status).toEqual('ok');
    expect(res.body.user.email).toEqual(validUser.email);
    expect(res.body.user.role).toEqual('patient');
    // Ensure passwordHash is not returned
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('should not register a duplicate email', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.statusCode).toEqual(409);
    expect(res.body.message).toMatch(/already exists/);
  });

  it('should log in an existing user and set a cookie', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app).post('/api/auth/login').send({
      email: validUser.email,
      password: validUser.password,
    });
    
    expect(res.statusCode).toEqual(200);
    expect(res.headers['set-cookie']).toBeDefined();
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/clearslot_token/);
    expect(cookie).toMatch(/HttpOnly/);
  });

  it('should reject login with wrong password', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app).post('/api/auth/login').send({
      email: validUser.email,
      password: 'WrongPassword',
    });
    
    expect(res.statusCode).toEqual(401);
    // Should be the same message as unknown email to prevent enumeration
    expect(res.body.message).toEqual('Invalid email or password.');
  });
});
