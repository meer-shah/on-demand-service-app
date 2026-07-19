import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { resetDb } from './testUtils';

const app = createApp();
const reg = { name: 'Alice', email: 'alice@test.dev', password: 'password123', phone: '12345' };

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('Auth (US-1) + self-profile (US-5)', () => {
  test('register → 201 with token, no passwordHash, role CUSTOMER', async () => {
    const res = await request(app).post('/api/auth/register').send(reg);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(reg.email);
    expect(res.body.user.role).toBe('CUSTOMER');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('duplicate email → 409', async () => {
    await request(app).post('/api/auth/register').send(reg);
    const res = await request(app).post('/api/auth/register').send(reg);
    expect(res.status).toBe(409);
  });

  test('can register as PROVIDER; cannot self-register as ADMIN', async () => {
    const prov = await request(app).post('/api/auth/register').send({ ...reg, email: 'p@test.dev', role: 'PROVIDER' });
    expect(prov.status).toBe(201);
    expect(prov.body.user.role).toBe('PROVIDER');
    const adminAttempt = await request(app).post('/api/auth/register').send({ ...reg, email: 'a@test.dev', role: 'ADMIN' });
    expect(adminAttempt.status).toBe(400);
  });

  test("a deactivated user's still-valid token is rejected (401)", async () => {
    const registered = await request(app).post('/api/auth/register').send(reg);
    await prisma.user.update({ where: { email: reg.email }, data: { isActive: false } });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${registered.body.token}`);
    expect(res.status).toBe(401);
  });

  test('password < 8 chars → 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...reg, password: 'short' });
    expect(res.status).toBe(400);
  });

  test('login wrong password → 401 with the same generic message', async () => {
    await request(app).post('/api/auth/register').send(reg);
    const res = await request(app).post('/api/auth/login').send({ email: reg.email, password: 'wrongpass1' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  test('login unknown email → 401 with the same generic message', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'nobody@test.dev', password: 'password123' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  test('deactivated account login → 403', async () => {
    await request(app).post('/api/auth/register').send(reg);
    await prisma.user.update({ where: { email: reg.email }, data: { isActive: false } });
    const res = await request(app).post('/api/auth/login').send({ email: reg.email, password: reg.password });
    expect(res.status).toBe(403);
  });

  test('/me → 401 without token, 200 with a valid token', async () => {
    const registered = await request(app).post('/api/auth/register').send(reg);
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    const ok = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${registered.body.token}`);
    expect(ok.status).toBe(200);
    expect(ok.body.user.email).toBe(reg.email);
  });

  test('PATCH /users/me updates name/phone and ignores role/email in body', async () => {
    const registered = await request(app).post('/api/auth/register').send(reg);
    const res = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${registered.body.token}`)
      .send({ name: 'Alice B', phone: '99999', role: 'ADMIN', email: 'hacker@test.dev' });
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Alice B');
    expect(res.body.user.phone).toBe('99999');
    expect(res.body.user.role).toBe('CUSTOMER');
    expect(res.body.user.email).toBe(reg.email);
  });
});
