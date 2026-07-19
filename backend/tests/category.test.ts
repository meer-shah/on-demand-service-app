import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { resetDb, makeUser, authHeader } from './testUtils';

const app = createApp();

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('Categories (US-11)', () => {
  test('GET /categories requires a valid JWT', async () => {
    expect((await request(app).get('/api/categories')).status).toBe(401);
    const { token } = await makeUser('CUSTOMER');
    expect((await request(app).get('/api/categories').set(authHeader(token))).status).toBe(200);
  });

  test('non-admin cannot create → 403; admin can → 201', async () => {
    const customer = await makeUser('CUSTOMER');
    const forbidden = await request(app).post('/api/categories').set(authHeader(customer.token)).send({ name: 'Cleaning' });
    expect(forbidden.status).toBe(403);

    const admin = await makeUser('ADMIN');
    const ok = await request(app).post('/api/categories').set(authHeader(admin.token)).send({ name: 'Cleaning' });
    expect(ok.status).toBe(201);
    expect(ok.body.category.name).toBe('Cleaning');
  });

  test('missing name → 400', async () => {
    const admin = await makeUser('ADMIN');
    const res = await request(app).post('/api/categories').set(authHeader(admin.token)).send({ description: 'x' });
    expect(res.status).toBe(400);
  });

  test('DELETE soft-deletes (isActive=false) and drops from the list, returns 200', async () => {
    const admin = await makeUser('ADMIN');
    const created = await request(app).post('/api/categories').set(authHeader(admin.token)).send({ name: 'Repair' });
    const id = created.body.category.id;

    const del = await request(app).delete(`/api/categories/${id}`).set(authHeader(admin.token));
    expect(del.status).toBe(200);

    const row = await prisma.serviceCategory.findUnique({ where: { id } });
    expect(row).not.toBeNull(); // still exists — soft delete
    expect(row!.isActive).toBe(false);

    const list = await request(app).get('/api/categories').set(authHeader(admin.token));
    expect(list.body.items.find((c: { id: number }) => c.id === id)).toBeUndefined();
  });
});
