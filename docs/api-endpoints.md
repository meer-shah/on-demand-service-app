# API Reference — On-Demand Service Application

Base URL: `http://localhost:4300/api`

**Auth:** every endpoint except `POST /auth/register` and `POST /auth/login` requires a header `Authorization: Bearer <token>`. The token is returned by register/login.

**Roles:** `CUSTOMER`, `PROVIDER`, `ADMIN` (from the JWT, enforced server-side).

**Errors:** all errors return `{ "error": "message" }` (plus `details` for validation) with the appropriate HTTP status.

---

## Auth

| Method | Path | Access | Body | Success |
|---|---|---|---|---|
| POST | `/auth/register` | public | `{ name, email, password, phone }` | `201 { user, token }` (role = CUSTOMER) |
| POST | `/auth/login` | public | `{ email, password }` | `200 { user, token }` |
| GET | `/auth/me` | any auth | — | `200 { user }` |

- Register: `400` invalid input / password < 8; `409` email already registered.
- Login: `401` wrong email **or** password (same message); `403` account deactivated.

## Users

| Method | Path | Access | Body | Success |
|---|---|---|---|---|
| PATCH | `/users/me` | any auth | `{ name?, phone? }` | `200 { user }` |
| GET | `/users` | ADMIN | `?role=&page=&limit=` | `200 { items, meta }` |
| POST | `/users` | ADMIN | `{ name, email, password, phone, role }` | `201 { user }` |
| PATCH | `/users/:id` | ADMIN | `{ isActive }` | `200 { user }` |

- `/users/me` ignores `email`/`role`/`isActive` in the body (only name/phone).
- `POST /users` is how providers/admins are created; `409` on duplicate email.

## Categories

| Method | Path | Access | Body | Success |
|---|---|---|---|---|
| GET | `/categories` | any auth | `?page=&limit=` | `200 { items, meta }` (active only) |
| POST | `/categories` | ADMIN | `{ name, description? }` | `201 { category }` |
| PUT | `/categories/:id` | ADMIN | `{ name?, description? }` | `200 { category }` |
| DELETE | `/categories/:id` | ADMIN | — | `200 { category }` (soft delete → `isActive=false`) |

## Services

| Method | Path | Access | Body | Success |
|---|---|---|---|---|
| GET | `/services` | any auth | `?categoryId=&page=&limit=` | `200 { items, meta }` (active only) |
| GET | `/services/:id/providers` | any auth | — | `200 { items }` (active providers offering it) |
| POST | `/services` | ADMIN | `{ categoryId, name, description?, price, durationMinutes }` | `201 { service }` |
| PUT | `/services/:id` | ADMIN | partial of create + `isActive?` | `200 { service }` |
| DELETE | `/services/:id` | ADMIN | — | `200 { service }` (soft delete) |

- `POST/PUT`: `400` if `price < 0` or `durationMinutes <= 0`.
- `/services/:id/providers`: `404` if service missing/inactive; `200 []` if none; deactivated providers excluded.

## Bookings

| Method | Path | Access | Body | Success |
|---|---|---|---|---|
| POST | `/bookings` | CUSTOMER | `{ serviceId, providerId, scheduledAt, address?, notes? }` | `201 { booking }` (PENDING) |
| GET | `/bookings` | any auth | `?page=&limit=` | `200 { items, meta }` (role-scoped) |
| GET | `/bookings/:id` | owner/provider/admin | — | `200 { booking }` |
| PATCH | `/bookings/:id/status` | see below | `{ status }` | `200 { booking }` |

- `POST`: `400` past date, provider doesn't offer service, or provider/service inactive.
- `GET`: customer → own; provider → assigned; admin → all (query filters ignored).
- **Status transitions** (`PATCH .../status`):
  - `PENDING → ACCEPTED | REJECTED` — assigned provider (or admin)
  - `ACCEPTED → IN_PROGRESS`, `IN_PROGRESS → COMPLETED` — assigned provider (or admin)
  - `PENDING → CANCELLED`, `ACCEPTED → CANCELLED` — owner customer (or admin)
  - `IN_PROGRESS → CANCELLED` — admin only
  - Terminal states (`REJECTED`, `COMPLETED`, `CANCELLED`) reject all changes → `400`.
  - `403` if role/ownership doesn't permit; `400` invalid transition; `404` unknown id.

## Provider self-service (PROVIDER only)

| Method | Path | Body | Success |
|---|---|---|---|
| GET | `/providers/me/availability` | — | `200 { items }` |
| PUT | `/providers/me/availability` | `{ slots: [{ dayOfWeek, startTime, endTime, isAvailable? }] }` | `200 { items }` (replace-all) |
| GET | `/providers/me/services` | — | `200 { items }` |
| PUT | `/providers/me/services` | `{ serviceIds: number[] }` | `200 { items }` (replace-all) |

- Availability PUT: `400` if `startTime >= endTime` or slots overlap on the same day.
- Services PUT: `400` if any `serviceId` is invalid/inactive.

## Admin

| Method | Path | Access | Success |
|---|---|---|---|
| GET | `/admin/dashboard` | ADMIN | `200 { userCount, bookingCount, bookingsByStatus }` |

## Health

| Method | Path | Access | Success |
|---|---|---|---|
| GET | `/health` | public | `200 { status: "ok" }` |
