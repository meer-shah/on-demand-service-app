# Deployment

Instructions for deploying each piece. No live target is required for the assignment — this documents *how* you would deploy. Everything is environment-driven, so deploying is mostly setting env vars and running build/start.

## 1. Database (MySQL)

Provision a managed MySQL 8+ instance (PlanetScale, Railway, AWS RDS, DigitalOcean, etc.). Note the connection string:

```
mysql://<user>:<password>@<host>:3306/<database>
```

Create the database, then apply the schema from the backend (see below) — or run `docs/schema.sql` directly.

## 2. Backend API

Host: any Node host (Railway, Render, Fly.io, a VPS, etc.).

**Environment variables** (from `backend/.env.example`):
- `DATABASE_URL` — the managed MySQL connection string
- `JWT_SECRET` — a long random string (≥ 16 chars); generate with `openssl rand -hex 32`
- `JWT_EXPIRES_IN` — e.g. `7d`
- `PORT` — provided by the host, or `4300`
- `CORS_ORIGINS` — the deployed admin panel origin (and any web client), comma-separated

**Build & run:**
```bash
npm ci
npx prisma generate            # generate the typed Prisma client (needed before tsc)
npx prisma migrate deploy      # apply migrations to the production DB (non-interactive)
npm run build                  # tsc -p tsconfig.build.json → dist/server.js
npm start                      # node dist/server.js
# optional: npm run db:seed    # only for a demo environment, never real data
```

Health check: `GET /api/health` → `{ "status": "ok" }`.

## 3. Admin panel (Next.js)

Host: **Vercel** (zero-config for Next.js) or any Node host.

**Environment variable:**
- `NEXT_PUBLIC_API_URL` — the deployed backend URL, e.g. `https://api.example.com/api`

**Build & run:**
```bash
npm ci
npm run build
npm start          # or let Vercel build/serve automatically
```

Make sure the backend's `CORS_ORIGINS` includes this panel's origin.

## 4. Customer website (Next.js)

Host: **Vercel** or any Node host (same shape as the admin panel).

**Environment variable:**
- `NEXT_PUBLIC_API_URL` — the deployed backend URL, e.g. `https://api.example.com/api`

**Build & run:**
```bash
npm ci
npm run build
npm start          # serves on :3400, or let Vercel build/serve automatically
```

Make sure the backend's `CORS_ORIGINS` includes this site's origin too.

## 5. Mobile app (Expo)

Host: distribute via **Expo Application Services (EAS)** or Expo Go for testing.

**Environment variable:**
- `EXPO_PUBLIC_API_URL` — the deployed backend URL (must be publicly reachable from devices)

**Build:**
```bash
npm ci
npx expo login
npx eas build --platform android    # or ios; produces an installable build
# for OTA JS updates to an existing build:
npx eas update
```

For quick testing without a store build, run `npm start` and open in Expo Go over the same network (or a tunnel: `npx expo start --tunnel`).

## Deployment checklist

- [ ] MySQL provisioned; `DATABASE_URL` set on the backend host
- [ ] `JWT_SECRET` set to a strong random value (not the dev default)
- [ ] `prisma migrate deploy` run against the production DB
- [ ] Backend `CORS_ORIGINS` includes the admin panel **and** website origins
- [ ] Admin `NEXT_PUBLIC_API_URL` points at the deployed backend
- [ ] Website `NEXT_PUBLIC_API_URL` points at the deployed backend
- [ ] Mobile `EXPO_PUBLIC_API_URL` points at the deployed backend (publicly reachable)
- [ ] HTTPS terminated in front of the backend (reverse proxy / host default)
