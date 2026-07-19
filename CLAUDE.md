# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status: BUILT (backend + admin + mobile + website)

This repo is a full-stack take-home assignment (`Full Stack Developer Assignment.pdf`) that is **fully planned AND implemented**: a tested backend (`backend/`), an admin panel (`admin/`), a role-aware mobile app (`mobile/`), and a customer website (`website/`), all under git. The design docs below remain the authoritative spec and encode decisions already made with the user — read them before changing behavior, keep them in sync with the code, and don't re-litigate settled decisions. (Build status detail: backend `npm test` is the source of truth for backend behavior; frontends are typecheck/build-verified.)

**Read these first (in order):**
1. `REQUIREMENTS.md` — the master spec: 15 numbered sections (features, user stories US-1..US-16, use cases UC-1..UC-7, UI, data model, technical architecture, per-endpoint acceptance criteria, and a "Decisions (finalized)" section).
2. `DIAGRAMS.md` — 10 Mermaid diagrams: use-case, architecture, module-dependency, ERD, DFD, sequences, booking state machine, validation flowchart. Kept in sync with REQUIREMENTS.
3. `docs/FOLDER_STRUCTURE.md` — the folder layout for the apps + the frontend reusability model.
4. `INTERVIEW_PREP.md` — a living Q&A doc; see the upkeep rule below.

## What is being built

An "Uber/Urban-Company for services" marketplace — three clients over **one shared backend + one MySQL database**:
- **Mobile app** (React Native / Expo, TypeScript) — role-aware: a `CUSTOMER` browses/books/cancels; a `PROVIDER` sees jobs and accepts/rejects/starts/completes them, and sets availability. One codebase, tab set chosen at runtime by `user.role`.
- **Admin panel** (Next.js App Router, TypeScript) — manage users, categories, services, bookings; dashboard.
- **Backend API** (Node.js + TypeScript + Express + Prisma + MySQL) — the single source of truth both clients talk to; REST + JWT.

All frontends use **React Query** for server state. Web apps (admin + website) style with **Tailwind + hand-written reusable components** (planned shadcn/ui, hand-written because its CLI is interactive); mobile uses **React Native `StyleSheet` + a shared `theme.ts`** (planned NativeWind, StyleSheet chosen for zero-config native+web reliability).

## Architecture that spans files (the big picture)

- **Backend is layered and function-based, NOT OOP:** `routes/ → controllers/ → services/ → Prisma`. Routes wire URL↔handler; controllers do req/res + zod validation; services hold business logic; Prisma is the only layer touching SQL. Plain exported functions per resource (`booking.service.ts` exports `createBooking`, `acceptBooking`, …) — **no service/controller classes**. The *only* classes are error types (`NotFoundError`, `ForbiddenError` extending `Error`) used for `instanceof` in a central error-handler middleware. Reuse comes from composition (shared middleware `requireAuth`/`requireRole`/`validate`, helpers like `paginate`) — not inheritance.
- **RBAC is enforced server-side on every route** via `requireRole([...])`, keyed off `req.user.role` decoded from the verified JWT — never trusted from the request body. Hiding a UI button is not a security boundary; the backend rejecting the request is.
- **Booking is a state machine.** `PENDING → ACCEPTED → IN_PROGRESS → COMPLETED` (happy path), with `REJECTED`/`CANCELLED` off-ramps; `REJECTED`/`COMPLETED`/`CANCELLED` are terminal. `PATCH /api/bookings/:id/status` is one endpoint whose allowed transitions depend on (role, current status, target). See REQUIREMENTS §11 for the exact matrix and DIAGRAMS #9 for the diagram — **keep those two in sync with each other and with the code.**
- **Frontend reusability model:** two component tiers — `components/ui/` (generic primitives) and `components/domain/` (mobile) / `components/shared/` (admin, app-aware). Data-fetching lives in reusable `hooks/` (`useBookings`, `useServices`). Screens/pages stay thin: they compose components and `map` over data; they never re-implement a card or a loading/empty/error state. See `docs/FOLDER_STRUCTURE.md`.

## Non-negotiable design decisions (do not silently change)

- **One `User` table** for all three roles (distinguished by a `role` enum), plus extension tables (`ProviderService`, `ProviderAvailability`) for provider-only data — not three separate user tables.
- **Customer picks a specific provider** at booking time (via the `ProviderService` many-to-many), not an open job pool.
- **Soft-delete** via `isActive` on `User`, `Service`, **and `ServiceCategory`** — never hard-delete rows referenced by bookings.
- **Cancellation:** a customer may cancel their own `PENDING`/`ACCEPTED` booking; admin may cancel any non-terminal booking.
- **Auth:** single JWT (HS256, ~7-day expiry), bcrypt passwords, no refresh token. Bearer token stored in `localStorage` (admin) / AsyncStorage (mobile) — same shape on both. Every route requires a valid JWT except register/login.
- **Push notification is mocked** as a *local* on-device notification (`expo-notifications`) triggered by a client-side diff when React Query refetches bookings — no FCM/APNs, no backend push. Only fires while the app is open/recently active (documented limitation, not a bug).
- **Self-registration**: public `POST /auth/register` may create a `CUSTOMER` or `PROVIDER` (role chosen at signup); **`ADMIN` is never self-registerable**. Admins/providers can also be created by the seed or admin `POST /api/users`. All three log in; admins are blocked from the mobile app and the customer website (they use the admin panel).
- **Deactivated provider** is excluded from bookable lists AND rejected at `POST /bookings` (not only hidden in the UI). Existing bookings are admin-cancelled, not reassigned (no reassign endpoint).
- **ORM is Prisma** (schema in `prisma/schema.prisma` once created; `docs/schema.sql` is the exported DDL deliverable).

## Coding standards (enforced — refactor if violated)

These are hard rules for all code written in this repo. If existing code is found violating them, refactor it rather than adding to the violation.

- **No file over 500 lines.** If a file approaches the limit, split it along responsibility lines (extract a helper module, a sub-router, a component, etc.) — never let one file sprawl.
- **Maintain a clear folder hierarchy with logical, consistent naming.** Create new folders as the structure needs them (follow `docs/FOLDER_STRUCTURE.md`); keep naming conventions uniform across the codebase (e.g. `*.service.ts` / `*.controller.ts` / `*.route.ts` on the backend; `PascalCase` components, `useX` hooks on the frontends). Same concept → same name everywhere.
- **Maximize reusability (DRY).** No copy-paste. Shared logic lives in one place and is imported: backend helpers/middleware; frontend `components/ui` + `components/domain|shared` + `hooks/`. Lists `map` over data into a single reusable component; they never re-implement a card or a loading/empty/error state. If the same code appears twice, extract it.
- **Follow SOLID** (applied to this function-based codebase): **SRP** — one responsibility per module/function/component; **OCP** — extend by adding modules, not editing existing ones; **LSP** — the error-class hierarchy substitutes cleanly; **ISP/DIP** — depend on the narrow layer below (controller→service→prisma), never reach around it. **If a SOLID violation is found, refactor it before continuing.**
- **Follow ACID in the database.** Multi-step writes run inside a Prisma `$transaction` (e.g. availability replace-all = delete + create atomically). Single-row state changes use a **compare-and-set** — `updateMany({ where: { id, status: expectedFrom }, data: {...} })` asserting exactly one row changed — NOT read-then-write (which races under MySQL's default isolation). Enforce integrity with schema-level constraints (FKs, unique, enums), not just app checks. Never leave a write half-applied.

## Local environment (native Windows, no Docker)

MySQL runs as a **portable, no-install binary** (not a Windows service) — start it once per boot before running the backend:
```powershell
D:\dev\_runtime\mysql\start-mysql.ps1   # start
D:\dev\_runtime\mysql\stop-mysql.ps1    # stop
```
Connection (goes in `backend/.env` as `DATABASE_URL`): host `localhost`, port `3306`, user `root`, **no password**, database `demo_service_app`. There is **no `mysql`/`gh` CLI** on PATH — GitHub Desktop is installed (git only), and MySQL server binaries live under `D:\dev\_runtime\mysql\bin`.

This project is separate from the `pillar`/`tradsta` apps in the parent `D:\dev\CLAUDE.md` charter (different repo, its own DB, no Coolify deploy) but follows the same philosophy: native Windows, portable DBs, no Docker, no monorepo tooling. When scaffolding, pick ports that don't clash with pillar (4100/3100) or tradsta (4200/3200) — e.g. backend 4300, admin 3300.

## When you scaffold (build order & conventions)

Three plain sibling folders — `backend/`, `admin/`, `mobile/` — each with its own `package.json`, run independently (no Turborepo/Nx). Build order: backend (Prisma schema + auth + RBAC + seed) → remaining endpoints → admin panel → mobile app → README + `docs/schema.sql` + `docs/api-endpoints.md`. After any Prisma schema change run `npx prisma generate` and set `$env:CHECKPOINT_DISABLE='1'` (Prisma telemetry hangs on a slow network). The seed script creates 1 admin, 2 providers, 2 customers, and sample categories/services — these become the README's sample credentials.

Relevant installed skills/agents assist here: the `prisma-database-setup`, `nodejs-backend-patterns`, `tanstack-query-best-practices`, and `tailwind-v4-shadcn` skills, and the `backend-architect` / `nextjs-developer` / `expo-react-native-expert` agents. Note the backend skill assumes `pg`/Postgres — take its architecture/middleware patterns but keep **Prisma over MySQL**.

## Repo-specific workflow: keep INTERVIEW_PREP.md current

The user is preparing to be interviewed on this project. **Whenever a non-obvious technical or product decision is finalized, append a matching Q&A entry to `INTERVIEW_PREP.md`** (likely interviewer question + a talking-point answer that explains the reasoning and tradeoffs) in the same turn — without being asked again. A finalized decision typically touches three docs: `REQUIREMENTS.md` (the spec), `INTERVIEW_PREP.md` (the Q&A), and sometimes `DIAGRAMS.md` (if a flow/state/structure changed). Renumber REQUIREMENTS sections when inserting.
