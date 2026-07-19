import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import * as userService from '../src/services/user.service';
import { resetDb, makeUser, authHeader } from './testUtils';

const app = createApp();

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('Admin users + dashboard (US-10, US-13)', () => {
  test('user endpoints are admin-only', async () => {
    const customer = await makeUser('CUSTOMER');
    expect((await request(app).get('/api/users').set(authHeader(customer.token))).status).toBe(403);
    expect((await request(app).get('/api/admin/dashboard').set(authHeader(customer.token))).status).toBe(403);
  });

  test('GET /users with an invalid role filter → 400 (not 500)', async () => {
    const admin = await makeUser('ADMIN');
    expect((await request(app).get('/api/users?role=foo').set(authHeader(admin.token))).status).toBe(400);
    expect((await request(app).get('/api/users?role=PROVIDER').set(authHeader(admin.token))).status).toBe(200);
  });

  test('admin creates a PROVIDER (409 on duplicate, no passwordHash returned)', async () => {
    const admin = await makeUser('ADMIN');
    const body = { name: 'Pat', email: 'pat@t.dev', password: 'password123', phone: '12345', role: 'PROVIDER' };

    const created = await request(app).post('/api/users').set(authHeader(admin.token)).send(body);
    expect(created.status).toBe(201);
    expect(created.body.user.role).toBe('PROVIDER');
    expect(created.body.user.passwordHash).toBeUndefined();

    const dup = await request(app).post('/api/users').set(authHeader(admin.token)).send(body);
    expect(dup.status).toBe(409);
  });

  test('admin deactivates a provider → they vanish from bookable lists', async () => {
    const admin = await makeUser('ADMIN', 'admin@t.dev');
    const provider = await makeUser('PROVIDER', 'prov@t.dev');
    const customer = await makeUser('CUSTOMER', 'cust@t.dev');
    const cat = await prisma.serviceCategory.create({ data: { name: 'Cleaning' } });
    const service = await prisma.service.create({ data: { categoryId: cat.id, name: 'Clean', price: 20, durationMinutes: 30 } });
    await prisma.providerService.create({ data: { providerId: provider.user.id, serviceId: service.id } });

    const before = await request(app).get(`/api/services/${service.id}/providers`).set(authHeader(customer.token));
    expect(before.body.items).toHaveLength(1);

    const patched = await request(app).patch(`/api/users/${provider.user.id}`).set(authHeader(admin.token)).send({ isActive: false });
    expect(patched.status).toBe(200);
    expect(patched.body.user.isActive).toBe(false);

    const after = await request(app).get(`/api/services/${service.id}/providers`).set(authHeader(customer.token));
    expect(after.body.items).toHaveLength(0);

    expect((await request(app).patch('/api/users/999999').set(authHeader(admin.token)).send({ isActive: false })).status).toBe(404);
  });

  test('admin cannot deactivate their own account → 400', async () => {
    const admin = await makeUser('ADMIN');
    const res = await request(app).patch(`/api/users/${admin.user.id}`).set(authHeader(admin.token)).send({ isActive: false });
    expect(res.status).toBe(400);
  });

  test('cannot deactivate the last active admin', async () => {
    const admin = await makeUser('ADMIN', 'solo-admin@t.dev');
    await expect(userService.setUserActive(admin.user.id, false)).rejects.toThrow(/last active admin/);
  });

  test('admin sees inactive categories/services with ?includeInactive=1 (for reactivation)', async () => {
    const admin = await makeUser('ADMIN');
    const cat = await prisma.serviceCategory.create({ data: { name: 'Gone', isActive: false } });
    const active = await request(app).get('/api/categories').set(authHeader(admin.token));
    expect(active.body.items.find((c: { id: number }) => c.id === cat.id)).toBeUndefined();
    const all = await request(app).get('/api/categories?includeInactive=1').set(authHeader(admin.token));
    expect(all.body.items.find((c: { id: number }) => c.id === cat.id)).toBeDefined();
  });

  test('dashboard returns live counts and bookings-by-status', async () => {
    const admin = await makeUser('ADMIN', 'admin@t.dev');
    const provider = await makeUser('PROVIDER', 'prov@t.dev');
    const customer = await makeUser('CUSTOMER', 'cust@t.dev');
    const cat = await prisma.serviceCategory.create({ data: { name: 'Cleaning' } });
    const service = await prisma.service.create({ data: { categoryId: cat.id, name: 'Clean', price: 20, durationMinutes: 30 } });
    const at = new Date(Date.now() + 86400000);
    await prisma.booking.createMany({
      data: [
        { customerId: customer.user.id, providerId: provider.user.id, serviceId: service.id, scheduledAt: at, status: 'PENDING' },
        { customerId: customer.user.id, providerId: provider.user.id, serviceId: service.id, scheduledAt: at, status: 'COMPLETED' },
      ],
    });

    const res = await request(app).get('/api/admin/dashboard').set(authHeader(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.userCount).toBe(3);
    expect(res.body.bookingCount).toBe(2);
    expect(res.body.bookingsByStatus.PENDING).toBe(1);
    expect(res.body.bookingsByStatus.COMPLETED).toBe(1);
  });
});
