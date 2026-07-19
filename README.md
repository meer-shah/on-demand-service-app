# On-Demand Service Application

A three-sided marketplace (an "Uber/Urban-Company for home services"): **customers** browse services and book a specific provider, **providers** accept/reject/run jobs and manage availability, and an **admin** manages users, the service catalog, and bookings. Built as three apps over one shared backend and MySQL database.

> Full requirements, design decisions, diagrams, and the build plan live in `REQUIREMENTS.md`, `DIAGRAMS.md`, `BUILD_PLAN.md`, and `docs/`. This README is the setup + run guide.

## Tech stack

| Part | Stack | Why |
|---|---|---|
| **Backend** (`backend/`) | Node.js · TypeScript · Express · Prisma · MySQL | REST API, layered & function-based; Prisma gives typed queries + migrations |
| **Admin panel** (`admin/`) | Next.js (App Router) · TypeScript · Tailwind · React Query | CRUD management + dashboard |
| **Mobile app** (`mobile/`) | Expo · React Native · TypeScript · React Navigation · React Query | Customer + provider, one role-aware app |
| **Website** (`website/`) | Next.js (App Router) · Tailwind · React Query | Customer web app (same flows as the mobile customer side) |
| **Database** | MySQL 8/9 | Relational schema (`docs/schema.sql`) |

Auth is JWT (Bearer token); role-based access (Customer/Provider/Admin) is enforced server-side on every route. See `docs/api-endpoints.md` for the full API.

## Architecture at a glance

```
Mobile app (customer + provider) ─┐
                                  ├──► Backend API (Express) ──► MySQL (Prisma)
Admin panel (web) ────────────────┘
```

One backend, one database, one source of truth. Both clients are role-aware faces over the same tested API. The backend is layered `routes → controllers → services → Prisma`, function-based, with a booking **state machine** (`PENDING → ACCEPTED → IN_PROGRESS → COMPLETED`, plus `REJECTED`/`CANCELLED`).

## Prerequisites

- **Node.js** 20+ and npm (built with Node 22).
- **MySQL** running locally on `localhost:3306`, user `root`, no password, with a database `demo_service_app` (and `demo_service_app_test` for the test suite — the test runner creates it automatically). Adjust `backend/.env` if your MySQL differs.
- For the mobile app: the **Expo Go** app on a phone, or an Android/iOS emulator, or a browser (Expo web).

## Setup & run

### 1. Backend (`backend/`)

```bash
cd backend
cp .env.example .env          # adjust DATABASE_URL / JWT_SECRET if needed
npm install
npm run prisma:migrate        # create tables in demo_service_app
npm run db:seed               # load demo users, services, bookings
npm run dev                   # → http://localhost:4300/api  (health: /api/health)
```

### 2. Admin panel (`admin/`)

```bash
cd admin
cp .env.example .env.local    # NEXT_PUBLIC_API_URL=http://localhost:4300/api
npm install
npm run dev                   # → http://localhost:3300  (log in as admin@demo.dev)
```

### 3. Mobile app (`mobile/`)

```bash
cd mobile
cp .env.example .env          # EXPO_PUBLIC_API_URL — see note below
npm install
npm start                     # then press 'w' for web, or scan the QR with Expo Go
# or run directly in a browser:
npm run web                   # → http://localhost:8081  (the app also builds & runs on web)
```

> **Physical device note:** `localhost` points at the phone, not your computer. On a real device set `EXPO_PUBLIC_API_URL` to your machine's LAN IP, e.g. `http://192.168.1.20:4300/api`. Emulator/web can use `localhost`.

### 4. Customer website (`website/`)

```bash
cd website
cp .env.example .env.local    # NEXT_PUBLIC_API_URL=http://localhost:4300/api
npm install
npm run dev                   # → http://localhost:3400  (log in as a customer)
```

The website mirrors the mobile customer experience (browse → pick provider → book → history/cancel → profile) in the browser, over the same backend.

## Sample credentials

All seeded accounts use the password **`Password123!`**.

| Role | Email | Use |
|---|---|---|
| Admin | `admin@demo.dev` | Admin panel |
| Provider | `provider1@demo.dev`, `provider2@demo.dev` | Mobile — provider view (jobs, availability) |
| Customer | `customer1@demo.dev`, `customer2@demo.dev` | Mobile — customer view (browse, book) |

The seed also creates 4 categories, 6 services, provider↔service offerings, availability, and 2 sample bookings.

## Tests

The backend ships an integration test suite (Jest + supertest) asserting the API acceptance criteria, plus a unit test of the booking state machine:

```bash
cd backend
npm test          # 34 tests across auth, users, categories, services, bookings, provider, admin
```

The test runner creates/resets a dedicated `demo_service_app_test` database automatically.

## Project structure

```
demo_for_job/
├── backend/     # Express + Prisma + MySQL API (+ tests, seed, schema)
├── admin/       # Next.js admin panel
├── mobile/      # Expo React Native app (customer + provider)
├── website/     # Next.js customer web app
├── docs/        # schema.sql, api-endpoints.md, FOLDER_STRUCTURE.md
├── REQUIREMENTS.md   DIAGRAMS.md   BUILD_PLAN.md   DEPLOYMENT.md
└── CLAUDE.md    # architecture + coding standards
```

## Notes on scope

- **Mocked push notification**: implemented as a local on-device notification (`expo-notifications`) that fires when the customer app refetches and sees a booking's status change. Not a real FCM/APNs push — it only fires while the app is open/recently active (documented tradeoff).
- **Deployment**: see `DEPLOYMENT.md`.
- The customer **website** ("same as mobile", a plus-point) is built in `website/` (Next.js).
