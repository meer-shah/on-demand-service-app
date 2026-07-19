# Build Plan — On-Demand Service Application

Incremental, test-as-you-go execution plan. The rule: **build one small chunk → test it against its acceptance criteria → only then move to the next chunk.** Where two built pieces meet (backend↔admin, backend↔mobile, all three), there is an explicit **integration checkpoint** that must pass before moving forward.

Every chunk traces back to acceptance criteria already written in `REQUIREMENTS.md` — the per-endpoint `AC:` blocks in §11 and the per-story bullets under US-1…US-16. Nothing here invents new requirements; it sequences the existing ones.

---

## How to read this plan

Each chunk is:

> **Chunk N.M — <name>**
> **Builds:** what code/files this chunk produces.
> **Satisfies:** the US / §11 acceptance criteria it must meet.
> **Test (gate):** the concrete check that must pass before the next chunk. This is the "done when".

A chunk is **not done** until its Test gate passes. Do not start the next chunk with a failing gate.

### Testing philosophy per layer
- **Backend chunks** → automated **integration tests** (Jest + supertest hitting the running app against a real MySQL test schema), asserting the exact §11 status codes and response shapes. This is the primary gate. A Postman collection is built alongside as the manual/deliverable form.
- **Frontend chunks** (admin, mobile) → **manual walkthrough** of the flow against the acceptance criteria is the primary gate (run the app, drive the screen, confirm it hits the real API and the AC holds). Add a component/unit test only where logic is non-trivial (e.g. the status-diff notification, the transition-button logic). Not a full test suite — proportionate to the assignment.
- **Integration checkpoints** → an end-to-end pass across the built layers (documented script of steps + expected results). Must be green before the next phase.

### Definition of Done for a chunk
1. Code written, follows the CLAUDE.md coding standards (≤500 lines/file, SOLID, DRY, ACID).
2. Its Test gate passes.
3. No regression: previously-passing chunk tests still pass.

---

## Phase 0 — Foundation (backend project + database)

**Chunk 0.1 — Backend scaffold**
- Builds: `backend/` with `package.json`, `tsconfig.json`, `.env`/`.env.example`, `.gitignore`, `src/config/env.ts` (zod-validated env), `src/app.ts`, `src/server.ts`, and a `GET /api/health` route.
- Satisfies: NFR — environment-based config; foundation for all §11 endpoints.
- Test (gate): `npm install` succeeds; `npm run dev` boots; `curl localhost:4300/api/health` → `200 {"status":"ok"}`. Booting with a missing required env var fails fast with a clear message.

**Chunk 0.2 — Prisma schema + migration**
- Builds: `prisma/schema.prisma` (6 models + 2 enums + relations + indexes, exactly per REQUIREMENTS §8), `src/lib/prisma.ts` (client singleton). Run first migration against local MySQL (`demo_service_app`, port 3306).
- Satisfies: §8 Data Requirements; ACID via schema-level FKs, unique(email/category name), enums, indexes on `Booking.customerId/providerId/status`.
- Test (gate): `prisma migrate dev` creates all 6 tables; `prisma studio` shows them; a throwaway script inserts a User + reads it back; unique-email violation is rejected by the DB (not just app code).

**Chunk 0.3 — Seed script**
- Builds: `prisma/seed.ts` — 1 admin, 2 providers, 2 customers, a few categories + services, provider↔service links, sample availability.
- Satisfies: README "sample credentials"; test data for every later chunk.
- Test (gate): `npm run db:seed` is idempotent (safe to re-run); afterward the DB has exactly the expected rows; passwords are bcrypt hashes, not plaintext.

---

## Phase 1 — Backend, resource by resource

**Chunk 1.1 — Shared kernel (the reusable spine)**
- Builds: `src/errors/` (AppError + typed subclasses), `src/middleware/` (camelCase filenames: `errorHandler`, `asyncHandler`, `validate` (zod), `requireAuth`, `requireRole`), `src/lib/` (`jwt`, `hash`, `pagination`), `src/types/` (AuthUser + Express augmentation), `src/domain/user.ts` (`toPublicUser`).
- Satisfies: cross-cutting AC for every endpoint — consistent `{error}` shape, RBAC, validation, password never returned. SOLID: these are the reused units every resource composes.
- Test (gate): unit tests — `jwt.sign→verify` round-trips; `hash`/`verify` correct; `pagination` clamps limits; `toPublicUser` strips `passwordHash`. `requireRole(['ADMIN'])` returns 403 for a non-admin token (via a temporary guarded test route).

**Chunk 1.2 — Auth + self-profile** (`/auth/register`, `/auth/login`, `/auth/me`, `PATCH /users/me`)
- Satisfies: US-1, US-5 (backend); §11 Auth + Users-self AC.
- Test (gate): register → 201, body has token + user, **no `passwordHash`**; duplicate email → 409; password <8 → 400; login wrong email *or* password → 401 with the **same** message; deactivated user login → 403; `/me` without/with bad token → 401, with valid token → 200; `PATCH /users/me` updates only the caller's own name/phone and ignores `email`/`role`/`isActive` in the body.

**Chunk 1.3 — Categories** (`GET/POST/PUT/DELETE /categories`)
- Satisfies: US-11; §11 Categories AC.
- Test (gate): list requires a valid JWT (401 without); create/update/delete → 403 for non-admin; missing name → 400; deleting a category referenced by a service does **not** hard-delete (soft `isActive=false`), returns 200.

**Chunk 1.4 — Services** (`GET/POST/PUT/DELETE /services`, `GET /services/:id/providers`)
- Satisfies: US-2, US-11; §11 Services AC.
- Test (gate): list returns only `isActive` services; `price<0` or `duration<=0` → 400; mutate admin-only (403 otherwise); `/services/:id/providers` → 404 for missing/inactive service, `200 []` when none offer it, and **excludes deactivated providers**.

**Chunk 1.5a — Bookings: create + read** (`POST /bookings`, `GET /bookings`, `GET /bookings/:id`)
- Satisfies: US-3, US-4, US-6; §11 Bookings create/list AC.
- Test (gate): create with future date → 201 `PENDING`; past date → 400 (server-side, not just client); provider without a `ProviderService` for the service → 400; `GET /bookings` is role-scoped from `req.user` (customer sees own; provider sees assigned; admin sees all) and a query-string role/user filter is **ignored**; a provider cannot read another provider's booking.

**Chunk 1.5b — Bookings: status state machine** (`PATCH /bookings/:id/status`)
- Satisfies: US-7, US-15, US-16; §11 transition matrix; DIAGRAMS #9.
- Test (gate): a parameterized test over the **full transition matrix** — every allowed (role, from→to) succeeds and every forbidden one returns 403/400; terminal states reject all changes (400) for every role incl. admin; customer can cancel own PENDING/ACCEPTED but not IN_PROGRESS; **ACID**: the transition is a **compare-and-set** — `updateMany({ where: { id, status: expectedFrom }, data: { status: to } })` asserting exactly 1 row changed, so a concurrent double-submit updates 0 rows on the loser (→ 409) and can't double-apply (no interactive transaction needed; race-safe under MySQL default isolation). Keep this file ≤500 lines; the transition rules (allowed edges + who-may) live in a separate `src/domain/booking-rules.ts` (SRP).

**Chunk 1.6 — Provider availability** (`GET/PUT /providers/me/availability`)
- Satisfies: US-8; §11 Availability AC.
- Test (gate): 403 if caller isn't a PROVIDER; PUT validates `startTime<endTime` and rejects same-day overlaps (400); **ACID**: replace-all runs in a `$transaction` (delete + create) so a failure never leaves a half-written schedule.

**Chunk 1.7 — Admin users + dashboard** (`GET /users`, `POST /users`, `PATCH /users/:id`, `GET /admin/dashboard`)
- Satisfies: US-10, US-13; §11 Admin AC; provider-creation decision (§15).
- Test (gate): all → 403 for non-admin; `POST /users` creates a user with a chosen role (incl. PROVIDER), 409 on duplicate email, no `passwordHash` in response; `PATCH` toggles `isActive` (and a deactivated provider then disappears from `/services/:id/providers` **and** is rejected by `POST /bookings`, re-verifying 1.4/1.5a); unknown id → 404; dashboard returns live `{userCount, bookingCount, bookingsByStatus}` matching the data.

### ▶ Integration Checkpoint A — Backend end-to-end (must pass before Phase 2)
Automated e2e (supertest) + Postman run of the **core loop** and the guard rails:
1. Register a customer; admin creates a category + service; a provider is linked to the service.
2. Customer books that provider → `PENDING`.
3. Provider `ACCEPT → IN_PROGRESS → COMPLETED`; customer's `GET /bookings` reflects each step.
4. Cancellation paths: customer cancels a PENDING booking; admin cancels an IN_PROGRESS one; customer is blocked from cancelling IN_PROGRESS.
5. Dashboard counts match reality; deactivating the provider removes them from bookable lists.
Gate: all green, no 500s, every response matches §11 shapes.

---

## Phase 2 — Admin panel (Next.js), page by page

**Chunk 2.1 — Admin scaffold + auth**
- Builds: Next.js App Router + Tailwind + hand-written reusable components (planned shadcn/ui) + React Query provider; `lib/api.ts` (Bearer from localStorage), `lib/auth.ts` (guard), `/login` page, dashboard route-group layout (sidebar).
- Satisfies: US-9; admin-only session.
- Test (gate): admin logs in and reaches the dashboard shell; a customer/provider login is rejected (403 surfaced as an error, not a crash); an unauthenticated visit to a protected page redirects to `/login`.

**Chunk 2.2 — Dashboard page** — US-13. Gate: stat cards show live counts from `GET /admin/dashboard`; loading + zero states render.

**Chunk 2.3 — Users page** — US-10. Gate: table lists users; deactivate/reactivate hits `PATCH /users/:id` and the row reflects it after refetch; confirm dialog before the action.

**Chunk 2.4 — Categories page** — US-11. Gate: full CRUD against the API through one reusable `DataTable` + `FormModal`; delete-in-use shows the soft-delete/blocked message.

**Chunk 2.5 — Services page** — US-11. Gate: CRUD works; the category dropdown is sourced from live `GET /categories`; price/duration validation surfaces the API's 400.

**Chunk 2.6 — Bookings page** — US-12. Gate: list with status/date/user filters; admin status-override control calls `PATCH /bookings/:id/status` and updates; empty-vs-no-results states distinct.

### ▶ Integration Checkpoint B — Backend + Admin (must pass before Phase 3)
Drive a full management flow through the UI: create category → create service → view a booking created via the API → override its status → confirm the change persisted (re-query API). Confirm reusable components (`DataTable`, `StatusBadge`, `ConfirmDialog`) are actually shared across pages, not duplicated. Gate: the admin panel fully operates the backend; no console errors.

---

## Phase 3 — Mobile app (Expo), flow by flow

**Chunk 3.1 — Mobile scaffold + auth + role-aware nav**
- Builds: Expo + TS + StyleSheet/theme.ts (planned NativeWind) + React Navigation + React Query; `lib/api.ts` (fetch + AsyncStorage token), `lib/auth.tsx` (context), auth screens, `RootNavigator` + `TabNavigator` that picks the tab set by `user.role`.
- Satisfies: US-1 (mobile side); role-aware routing.
- Test (gate): customer login → customer tabs (Home/My Bookings/Profile); provider login → provider tabs (My Jobs/Availability/Profile); signup creates a CUSTOMER and lands logged-in; token persists across app reload.

**Chunk 3.2 — Customer: browse services** — US-2. Gate: service list (category filter, cards), detail shows providers via `GET /services/:id/providers`; loading/empty/error states via reusable components.

**Chunk 3.3 — Customer: book** — US-3. Gate: pick provider + future date/time → `POST /bookings`; past date blocked client-side *and* the server 400 handled; new booking appears in My Bookings.

**Chunk 3.4 — Customer: bookings + cancel** — US-4, US-15. Gate: history newest-first with `StatusBadge`; Cancel shows only on PENDING/ACCEPTED and calls the status endpoint; detail screen.

**Chunk 3.5 — Provider: jobs + accept/reject/start/complete** — US-6, US-7, US-16. Gate: My Jobs tabs (Pending/Accepted/In-Progress/Past); each card shows only the currently-valid action; each transition calls the API and moves the job; a provider never sees another's jobs.

**Chunk 3.6 — Provider: availability** — US-8. Gate: weekly grid, edit + save via `PUT /providers/me/availability`; save/confirm states.

**Chunk 3.7 — Profile (both roles)** — US-5. Gate: view/edit name + phone; logout clears token.

**Chunk 3.8 — Mocked local notification** — US-14, UC-7. Gate: after a status change (driven from admin or another device), the customer app's refetch diff fires a local notification; tapping it opens the booking; denied permission degrades silently. Add a small unit test for the "status changed since cached?" diff logic (the one piece of real logic).

### ▶ Integration Checkpoint C — Full system (must pass before Phase 4)
The whole triangle, live: customer books on mobile → provider accepts/starts/completes on mobile → admin sees it and can override on web → customer gets the mocked notification and sees the final status. Run the seeded sample accounts end-to-end. Gate: one continuous flow works across all three clients with no manual DB fiddling.

---

## Phase 4 — Deliverables & wrap

**Chunk 4.1 — README.md** — project overview, tech-stack rationale, setup (incl. MySQL start scripts + `.env`), run instructions per app, sample credentials from the seed.
**Chunk 4.2 — Schema + API docs** — `docs/schema.sql` (exported DDL) + `docs/api-endpoints.md` (finalize to match the built API) + the Postman collection from Phase 1.
**Chunk 4.3 — Repo hygiene + final pass** — `git init`, sensible root `.gitignore`, first commit history, one last Checkpoint-C run.

**Committed bonus deliverables (assignment "Bonus" section — explicitly requested):**
- **Mocked push notification** — already built and tested in Chunk 3.8 (local `expo-notifications`, client-side status diff). No extra chunk; verified at Checkpoint C.
- **Unit / integration tests** — the backend Jest + supertest suite that gates Chunks 1.1–1.7 *is* the test deliverable; ensure it's runnable via `npm test` and covers the §11 acceptance criteria. Frontend gets targeted unit tests where there's real logic (the notification diff, transition-button gating).
- **Chunk 4.4 — Deployment instructions** — a `DEPLOYMENT.md` (and README section) documenting how to deploy each piece: backend (Node host + managed MySQL, env vars, `prisma migrate deploy`, build/start), admin panel (Vercel/Node, `NEXT_PUBLIC_API_URL`), mobile (Expo EAS build / `expo publish`). Instructions-only (no live target required) — matches the assignment's "deployment instructions or live demo" bonus. Test (gate): a reviewer could follow it start-to-finish; env vars and commands match the actual code.

### Phase 5 — Customer website (PDF plus-point) — BUILT (`website/`)
A Next.js customer-facing site mirroring the mobile customer flows (browse → pick provider → book → history/cancel → profile) over the same backend, reusing the admin panel's Next.js + React Query + API-client patterns. Customer-only (providers use the mobile app; admins use the admin panel). Same acceptance criteria as the mobile customer chunks (US-1..US-5); build passes.

**Optional stretch beyond that:** mocked payment step on the booking flow; a live demo deployment.

---

## Traceability (nothing dropped)

| Requirement | Built & tested in |
|---|---|
| US-1 Auth | 1.2, 3.1 |
| US-2 Browse | 1.4, 3.2 |
| US-3 Book | 1.5a, 3.3 |
| US-4 History | 1.5a, 3.4 |
| US-5 Profile | 1.2 (`PATCH /users/me`), 3.7 |
| US-6 Job list | 1.5a, 3.5 |
| US-7 Accept/Reject | 1.5b, 3.5 |
| US-8 Availability | 1.6, 3.6 |
| US-9 Admin login | 1.1/1.2, 2.1 |
| US-10 Manage users | 1.7, 2.3 |
| US-11 Categories/Services | 1.3, 1.4, 2.4, 2.5 |
| US-12 Booking override | 1.5b, 2.6 |
| US-13 Dashboard | 1.7, 2.2 |
| US-14 Notification | 3.8 |
| US-15 Cancel | 1.5b, 3.4 |
| US-16 Start/Complete | 1.5b, 3.5 |

## Progress tracker (all complete)
- [x] 0.1 scaffold · [x] 0.2 schema · [x] 0.3 seed
- [x] 1.1 kernel · [x] 1.2 auth · [x] 1.3 categories · [x] 1.4 services · [x] 1.5a bookings r/w · [x] 1.5b status · [x] 1.6 availability · [x] 1.7 admin · [x] **Checkpoint A** (38 tests)
- [x] 2.1 scaffold · [x] 2.2 dashboard · [x] 2.3 users · [x] 2.4 categories · [x] 2.5 services · [x] 2.6 bookings · [x] **Checkpoint B**
- [x] 3.1 scaffold · [x] 3.2 browse · [x] 3.3 book · [x] 3.4 bookings/cancel · [x] 3.5 jobs · [x] 3.6 availability · [x] 3.7 profile · [x] 3.8 notification · [x] **Checkpoint C**
- [x] 4.1 README · [x] 4.2 schema/API docs · [x] 4.3 git + final pass · [x] 4.4 DEPLOYMENT.md · [x] test suite runnable (`npm test`)
- [x] **Phase 5 customer website** (`website/`) — built, not deferred
