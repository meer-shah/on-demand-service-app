import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { resetDb, makeUser, authHeader } from './testUtils';

const app = createApp();

async function makeCategory(name = 'Cleaning') {
  return prisma.serviceCategory.create({ data: { name } });
}

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('Services (US-2, US-11)', () => {
  test('list requires JWT and returns only active services', async () => {
    const cat = await makeCategory();
    await prisma.service.create({ data: { categoryId: cat.id, name: 'Deep clean', price: 50, durationMinutes: 90 } });
    await prisma.service.create({ data: { categoryId: cat.id, name: 'Old', price: 10, durationMinutes: 30, isActive: false } });

    expect((await request(app).get('/api/services')).status).toBe(401);
    const { token } = await makeUser('CUSTOMER');
    const res = await request(app).get('/api/services').set(authHeader(token));
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].name).toBe('Deep clean');
  });

  test('create: admin-only, and rejects price<0 / duration<=0', async () => {
    const cat = await makeCategory();
    const customer = await makeUser('CUSTOMER');
    const admin = await makeUser('ADMIN');

    const forbidden = await request(app).post('/api/services').set(authHeader(customer.token))
      .send({ categoryId: cat.id, name: 'X', price: 10, durationMinutes: 30 });
    expect(forbidden.status).toBe(403);

    const badPrice = await request(app).post('/api/services').set(authHeader(admin.token))
      .send({ categoryId: cat.id, name: 'X', price: -1, durationMinutes: 30 });
    expect(badPrice.status).toBe(400);

    const badDuration = await request(app).post('/api/services').set(authHeader(admin.token))
      .send({ categoryId: cat.id, name: 'X', price: 10, durationMinutes: 0 });
    expect(badDuration.status).toBe(400);

    const ok = await request(app).post('/api/services').set(authHeader(admin.token))
      .send({ categoryId: cat.id, name: 'Wax', price: 20, durationMinutes: 45 });
    expect(ok.status).toBe(201);
  });

  test('GET /services/:id/providers: 404 missing, 200 [] when none, excludes inactive providers', async () => {
    const customer = await makeUser('CUSTOMER');
    const cat = await makeCategory();
    const service = await prisma.service.create({ data: { categoryId: cat.id, name: 'Plumbing', price: 80, durationMinutes: 60 } });

    // missing service
    expect((await request(app).get('/api/services/99999/providers').set(authHeader(customer.token))).status).toBe(404);

    // exists but no providers offer it
    const none = await request(app).get(`/api/services/${service.id}/providers`).set(authHeader(customer.token));
    expect(none.status).toBe(200);
    expect(none.body.items).toEqual([]);

    // one active + one deactivated provider both offer it
    const active = await makeUser('PROVIDER', 'active-prov@t.dev');
    const inactive = await makeUser('PROVIDER', 'inactive-prov@t.dev');
    await prisma.user.update({ where: { id: inactive.user.id }, data: { isActive: false } });
    await prisma.providerService.createMany({
      data: [
        { providerId: active.user.id, serviceId: service.id },
        { providerId: inactive.user.id, serviceId: service.id },
      ],
    });

    const res = await request(app).get(`/api/services/${service.id}/providers`).set(authHeader(customer.token));
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].id).toBe(active.user.id);
    // Only id/name/phone are exposed — not email/passwordHash/timestamps.
    expect(res.body.items[0].email).toBeUndefined();
    expect(res.body.items[0].passwordHash).toBeUndefined();
  });
});
