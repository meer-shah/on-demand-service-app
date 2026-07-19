import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { resetDb, makeUser, authHeader } from './testUtils';

const app = createApp();

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('Provider availability (US-8)', () => {
  test('non-provider → 403', async () => {
    const customer = await makeUser('CUSTOMER');
    expect((await request(app).get('/api/providers/me/availability').set(authHeader(customer.token))).status).toBe(403);
  });

  test('PUT replaces the week; overlaps and bad ranges rejected', async () => {
    const provider = await makeUser('PROVIDER');
    const h = authHeader(provider.token);

    // startTime >= endTime → 400
    const badRange = await request(app).put('/api/providers/me/availability').set(h)
      .send({ slots: [{ dayOfWeek: 1, startTime: '10:00', endTime: '09:00' }] });
    expect(badRange.status).toBe(400);

    // overlap on the same day → 400
    const overlap = await request(app).put('/api/providers/me/availability').set(h)
      .send({ slots: [
        { dayOfWeek: 1, startTime: '09:00', endTime: '12:00' },
        { dayOfWeek: 1, startTime: '11:00', endTime: '13:00' },
      ] });
    expect(overlap.status).toBe(400);

    // valid set → 200, and replaces
    const ok = await request(app).put('/api/providers/me/availability').set(h)
      .send({ slots: [
        { dayOfWeek: 1, startTime: '09:00', endTime: '12:00' },
        { dayOfWeek: 2, startTime: '13:00', endTime: '17:00' },
      ] });
    expect(ok.status).toBe(200);
    expect(ok.body.items).toHaveLength(2);

    const replaced = await request(app).put('/api/providers/me/availability').set(h)
      .send({ slots: [{ dayOfWeek: 3, startTime: '08:00', endTime: '10:00' }] });
    expect(replaced.body.items).toHaveLength(1);
    expect(replaced.body.items[0].dayOfWeek).toBe(3);
  });
});

describe('Provider offered services (populates ProviderService)', () => {
  test('PUT sets offerings; invalid service → 400; provider then appears in /services/:id/providers', async () => {
    const provider = await makeUser('PROVIDER', 'prov@t.dev');
    const customer = await makeUser('CUSTOMER', 'cust@t.dev');
    const cat = await prisma.serviceCategory.create({ data: { name: 'Cleaning' } });
    const service = await prisma.service.create({ data: { categoryId: cat.id, name: 'Deep clean', price: 50, durationMinutes: 90 } });

    const bad = await request(app).put('/api/providers/me/services').set(authHeader(provider.token))
      .send({ serviceIds: [999999] });
    expect(bad.status).toBe(400);

    const ok = await request(app).put('/api/providers/me/services').set(authHeader(provider.token))
      .send({ serviceIds: [service.id] });
    expect(ok.status).toBe(200);

    const providers = await request(app).get(`/api/services/${service.id}/providers`).set(authHeader(customer.token));
    expect(providers.body.items).toHaveLength(1);
    expect(providers.body.items[0].id).toBe(provider.user.id);
    expect(providers.body.items[0].email).toBeUndefined();
  });

  test('a deactivated service drops out of my offered list (no save lockout)', async () => {
    const provider = await makeUser('PROVIDER', 'p2@t.dev');
    const cat = await prisma.serviceCategory.create({ data: { name: 'Cleaning' } });
    const s1 = await prisma.service.create({ data: { categoryId: cat.id, name: 'S1', price: 10, durationMinutes: 30 } });
    const s2 = await prisma.service.create({ data: { categoryId: cat.id, name: 'S2', price: 10, durationMinutes: 30 } });
    await request(app).put('/api/providers/me/services').set(authHeader(provider.token)).send({ serviceIds: [s1.id, s2.id] });

    await prisma.service.update({ where: { id: s1.id }, data: { isActive: false } });

    const offered = await request(app).get('/api/providers/me/services').set(authHeader(provider.token));
    expect(offered.body.items.map((o: { serviceId: number }) => o.serviceId)).toEqual([s2.id]);

    const save = await request(app).put('/api/providers/me/services').set(authHeader(provider.token)).send({ serviceIds: [s2.id] });
    expect(save.status).toBe(200);
  });
});
