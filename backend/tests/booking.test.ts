import request from 'supertest';
import type { BookingStatus } from '@prisma/client';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { resetDb, makeUser, authHeader } from './testUtils';

const app = createApp();
const future = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

async function scenario() {
  const customer = await makeUser('CUSTOMER', 'cust@t.dev');
  const provider = await makeUser('PROVIDER', 'prov@t.dev');
  const admin = await makeUser('ADMIN', 'admin@t.dev');
  const category = await prisma.serviceCategory.create({ data: { name: 'Cleaning' } });
  const service = await prisma.service.create({ data: { categoryId: category.id, name: 'Deep clean', price: 50, durationMinutes: 90 } });
  await prisma.providerService.create({ data: { providerId: provider.user.id, serviceId: service.id } });
  return { customer, provider, admin, service };
}

async function makeBooking(customerId: number, providerId: number, serviceId: number, status: BookingStatus = 'PENDING') {
  return prisma.booking.create({ data: { customerId, providerId, serviceId, scheduledAt: new Date(future()), status } });
}

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('Bookings — create & read (US-3, US-4, US-6)', () => {
  test('customer creates a future booking → 201 PENDING', async () => {
    const { customer, provider, service } = await scenario();
    const res = await request(app).post('/api/bookings').set(authHeader(customer.token))
      .send({ serviceId: service.id, providerId: provider.user.id, scheduledAt: future() });
    expect(res.status).toBe(201);
    expect(res.body.booking.status).toBe('PENDING');
  });

  test('past date → 400', async () => {
    const { customer, provider, service } = await scenario();
    const res = await request(app).post('/api/bookings').set(authHeader(customer.token))
      .send({ serviceId: service.id, providerId: provider.user.id, scheduledAt: new Date(Date.now() - 1000).toISOString() });
    expect(res.status).toBe(400);
  });

  test('provider that does not offer the service → 400', async () => {
    const { customer, service } = await scenario();
    const other = await makeUser('PROVIDER', 'other-prov@t.dev');
    const res = await request(app).post('/api/bookings').set(authHeader(customer.token))
      .send({ serviceId: service.id, providerId: other.user.id, scheduledAt: future() });
    expect(res.status).toBe(400);
  });

  test('deactivated provider → 400 (not bookable even directly)', async () => {
    const { customer, provider, service } = await scenario();
    await prisma.user.update({ where: { id: provider.user.id }, data: { isActive: false } });
    const res = await request(app).post('/api/bookings').set(authHeader(customer.token))
      .send({ serviceId: service.id, providerId: provider.user.id, scheduledAt: future() });
    expect(res.status).toBe(400);
  });

  test('a provider cannot create a booking → 403', async () => {
    const { provider, service } = await scenario();
    const res = await request(app).post('/api/bookings').set(authHeader(provider.token))
      .send({ serviceId: service.id, providerId: provider.user.id, scheduledAt: future() });
    expect(res.status).toBe(403);
  });

  test('list is role-scoped and ignores query filters', async () => {
    const { customer, provider, admin, service } = await scenario();
    await makeBooking(customer.user.id, provider.user.id, service.id);

    const asCustomer = await request(app).get('/api/bookings?customerId=999').set(authHeader(customer.token));
    expect(asCustomer.body.items).toHaveLength(1); // own, filter ignored
    const asProvider = await request(app).get('/api/bookings').set(authHeader(provider.token));
    expect(asProvider.body.items).toHaveLength(1); // assigned
    const asAdmin = await request(app).get('/api/bookings').set(authHeader(admin.token));
    expect(asAdmin.body.items).toHaveLength(1); // all
  });

  test('GET /:id: owner/provider/admin allowed, other customer 403, missing 404', async () => {
    const { customer, provider, admin, service } = await scenario();
    const booking = await makeBooking(customer.user.id, provider.user.id, service.id);
    const stranger = await makeUser('CUSTOMER', 'stranger@t.dev');

    expect((await request(app).get(`/api/bookings/${booking.id}`).set(authHeader(customer.token))).status).toBe(200);
    expect((await request(app).get(`/api/bookings/${booking.id}`).set(authHeader(provider.token))).status).toBe(200);
    expect((await request(app).get(`/api/bookings/${booking.id}`).set(authHeader(admin.token))).status).toBe(200);
    expect((await request(app).get(`/api/bookings/${booking.id}`).set(authHeader(stranger.token))).status).toBe(403);
    expect((await request(app).get('/api/bookings/99999').set(authHeader(admin.token))).status).toBe(404);
  });
});

describe('Bookings — status state machine (US-7, US-15, US-16)', () => {
  const patch = (token: string, id: number, status: string) =>
    request(app).patch(`/api/bookings/${id}/status`).set(authHeader(token)).send({ status });

  test('provider drives ACCEPTED → IN_PROGRESS → COMPLETED, then terminal is locked', async () => {
    const { customer, provider, admin, service } = await scenario();
    const b = await makeBooking(customer.user.id, provider.user.id, service.id);
    expect((await patch(provider.token, b.id, 'ACCEPTED')).status).toBe(200);
    expect((await patch(provider.token, b.id, 'IN_PROGRESS')).status).toBe(200);
    expect((await patch(provider.token, b.id, 'COMPLETED')).status).toBe(200);
    // terminal — any further change is 400, even for admin
    expect((await patch(admin.token, b.id, 'PENDING')).status).toBe(400);
  });

  test('forbidden actors get 403; invalid edges get 400', async () => {
    const { customer, provider, admin, service } = await scenario();
    const stranger = await makeUser('PROVIDER', 'stranger-prov@t.dev');
    const b = await makeBooking(customer.user.id, provider.user.id, service.id);

    expect((await patch(customer.token, b.id, 'ACCEPTED')).status).toBe(403); // customer can't accept
    expect((await patch(stranger.token, b.id, 'ACCEPTED')).status).toBe(403); // unassigned provider
    expect((await patch(provider.token, b.id, 'COMPLETED')).status).toBe(400); // wrong order from PENDING
    expect((await patch(admin.token, b.id, 'ACCEPTED')).status).toBe(200); // admin may
  });

  test('customer cancels own PENDING/ACCEPTED but not IN_PROGRESS; admin can', async () => {
    const s = await scenario();
    const pending = await makeBooking(s.customer.user.id, s.provider.user.id, s.service.id, 'PENDING');
    expect((await patch(s.customer.token, pending.id, 'CANCELLED')).status).toBe(200);

    const accepted = await makeBooking(s.customer.user.id, s.provider.user.id, s.service.id, 'ACCEPTED');
    expect((await patch(s.customer.token, accepted.id, 'CANCELLED')).status).toBe(200);

    const inProgress = await makeBooking(s.customer.user.id, s.provider.user.id, s.service.id, 'IN_PROGRESS');
    expect((await patch(s.customer.token, inProgress.id, 'CANCELLED')).status).toBe(403);
    expect((await patch(s.admin.token, inProgress.id, 'CANCELLED')).status).toBe(200);
  });
});
