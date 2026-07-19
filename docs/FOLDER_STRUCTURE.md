# Folder Structure — On-Demand Service Application

How the three apps are organized, and **how the structure enforces reusability**. The guiding rule is the same on every layer: *write a thing once, in one place, and reference it everywhere it's needed* — reusable **functions** on the backend, reusable **components + hooks** on the frontends.

```
demo_for_job/
├── backend/          # Node + TypeScript + Express + Prisma + MySQL
├── admin/            # Next.js admin panel
├── mobile/           # Expo React Native app (customer + provider, role-aware)
├── docs/
│   ├── schema.sql            # exported DDL (deliverable)
│   ├── api-endpoints.md      # REST API reference (deliverable)
│   └── FOLDER_STRUCTURE.md   # this file
├── README.md
├── REQUIREMENTS.md
├── DIAGRAMS.md
├── INTERVIEW_PREP.md
└── .gitignore
```

No monorepo tooling — three independent apps, each with its own `package.json`, run in its own terminal.

---

## backend/ — layer-first, function-based

Reuse here = **small pure functions composed together** (no base classes; see INTERVIEW_PREP "OOP vs Functional"). Each resource is one file per layer, so `bookings` = `bookings.route.ts` → `bookings.controller.ts` → `booking.service.ts`.

```
backend/
├── prisma/
│   ├── schema.prisma            # the 6 models — single source of the DB
│   └── seed.ts                  # 1 admin, 2 providers, 2 customers, sample services
├── src/
│   ├── config/
│   │   └── env.ts               # reads + validates .env ONCE, exported typed
│   ├── lib/                     # ← reusable helpers, imported everywhere
│   │   ├── prisma.ts            # the ONE Prisma client instance (reused by every service)
│   │   ├── jwt.ts               # signJwt / verifyJwt
│   │   ├── hash.ts              # bcrypt hash / compare
│   │   └── paginate.ts          # shared skip/take + meta — reused by every list endpoint
│   ├── errors/                  # ← the one place classes ARE used (typed error values)
│   │   └── index.ts             # AppError, NotFoundError, ForbiddenError, ValidationError
│   ├── middleware/              # ← reusable request-pipeline functions
│   │   ├── requireAuth.ts       # verify JWT, attach req.user — reused on every protected route
│   │   ├── requireRole.ts       # requireRole(['ADMIN']) — reused wherever RBAC is needed
│   │   ├── validate.ts          # validate(schema) — runs a zod schema, reused on every write route
│   │   └── errorHandler.ts      # maps thrown errors → { error } + status (one place, all routes)
│   ├── routes/                  # layer 1 — URL → handler wiring
│   │   ├── auth.route.ts
│   │   ├── services.route.ts
│   │   ├── categories.route.ts
│   │   ├── bookings.route.ts
│   │   ├── providers.route.ts
│   │   └── users.route.ts
│   ├── controllers/             # layer 2 — req/res, calls a service, no business logic
│   │   └── *.controller.ts      # one per resource
│   ├── services/                # layer 3 — business logic (the brain)
│   │   └── *.service.ts          # one per resource; the only place rules live
│   ├── validators/              # zod schemas per resource — reused by validate() middleware
│   │   └── *.schema.ts
│   ├── domain/                  # pure business rules + response projections (SRP, no I/O)
│   │   ├── user.ts              # toPublicUser → PublicUser = Omit<User,'passwordHash'>
│   │   └── booking-rules.ts     # allowed status transitions + who-may-do-what (the state machine)
│   ├── types/                   # cross-cutting contracts (AuthUser, PageParams) + Express augmentation
│   │   └── index.ts
│   ├── app.ts                   # assembles express (mounts middleware + routes)
│   └── server.ts                # starts listening on PORT
├── .env                         # gitignored
├── .env.example                 # committed (keys only)
├── package.json
└── tsconfig.json
```

**Reuse example:** `paginate()`, `requireAuth`, `requireRole(['ADMIN'])`, and `validate(bookingSchema)` are each written once in `lib/` or `middleware/` and pulled into any route by import. A new endpoint composes existing pieces instead of re-implementing auth/validation/pagination.

---

## Frontend reusability model (applies to BOTH admin & mobile)

The two-tier component split is the core idea:

| Tier | Folder | Knows about app data? | Examples |
|---|---|---|---|
| **1. UI primitives** | `components/ui/` | No — generic, liftable to any app | Button, Card, Badge, Input, Spinner, EmptyState |
| **2. Domain components** | `components/domain/` (mobile) · `components/shared/` (admin) | Yes — this app's data | BookingCard, StatusBadge, ServiceCard, DataTable |

Plus **`hooks/`** = reuse at the *data* layer (`useBookings`, `useServices` — one hook, every screen that needs bookings imports it).

**The pattern:** `map` is the loop, the component is the reusable unit. Screens stay thin — they compose reusables and map over data; they never re-implement a card or a loading spinner.

```tsx
const { data, isLoading, error, refetch } = useBookings();   // reusable hook
if (isLoading) return <LoadingState />;                       // reusable
if (error)     return <ErrorState onRetry={refetch} />;       // reusable
if (!data.length) return <EmptyState message="No bookings yet" />;  // reusable
return <FlatList data={data}
  renderItem={({ item }) => <BookingCard booking={item} />} />; // styled ONCE, reused everywhere
```

---

## mobile/ — Expo (customer + provider share components)

```
mobile/
├── src/
│   ├── navigation/
│   │   ├── RootNavigator.tsx     # auth stack vs app stack
│   │   └── TabNavigator.tsx      # picks the tab set by user.role (the role-aware switch)
│   ├── screens/                  # thin — compose components, no styling logic duplicated
│   │   ├── auth/                 # LoginScreen, SignupScreen
│   │   ├── customer/             # ServiceList, ServiceDetail, Book, MyBookings, BookingDetail
│   │   ├── provider/             # MyJobs, JobDetail, Availability
│   │   └── ProfileScreen.tsx     # shared by both roles
│   ├── components/
│   │   ├── ui/                   # Button, Card, Badge, TextField, Screen, EmptyState, LoadingState, ErrorState
│   │   └── domain/               # app-aware, composed from ui/
│   │       ├── StatusBadge.tsx   # status pill — reused in MyBookings, BookingDetail, MyJobs, JobDetail
│   │       ├── BookingCard.tsx   # one booking row — reused by CUSTOMER and PROVIDER lists alike
│   │       ├── ServiceCard.tsx   # reused in ServiceList
│   │       └── ProviderCard.tsx  # reused in ServiceDetail's provider list
│   ├── hooks/                    # useServices, useBookings, useAuth (React Query — reused across screens)
│   ├── lib/
│   │   ├── api.ts                # axios instance + token interceptor
│   │   ├── auth.ts               # token in AsyncStorage
│   │   └── notifications.ts      # expo-notifications + the status-diff logic (UC-7)
│   └── types/                    # shared TS types (Booking, Service, User…) — mirror backend shapes
├── App.tsx
├── app.json                      # Expo config
├── .env / .env.example           # EXPO_PUBLIC_API_URL
│   └── theme.ts                  # StyleSheet design tokens (colours, spacing, per-status colours)
└── package.json
```

**Biggest reuse win:** `StatusBadge` and `BookingCard` are shared between the customer's "My Bookings" and the provider's "My Jobs" — same data shape, same card, one component. The status→color mapping (green=accepted, red=rejected) lives in `StatusBadge` alone, so changing it updates every screen.

---

## admin/ — Next.js App Router

```
admin/
├── src/
│   ├── app/
│   │   ├── login/page.tsx
│   │   ├── (dashboard)/          # route group with shared sidebar layout
│   │   │   ├── layout.tsx        # sidebar + auth guard (reused by all inner pages)
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── users/page.tsx
│   │   │   ├── services/page.tsx
│   │   │   ├── categories/page.tsx
│   │   │   └── bookings/page.tsx
│   │   ├── layout.tsx            # root — wraps React Query provider
│   │   └── providers.tsx
│   ├── components/
│   │   ├── ui/                   # hand-written Tailwind — Button, Input, Card, Badge, Modal, states
│   │   └── shared/               # composed, app-aware, reused across pages
│   │       ├── DataTable.tsx     # ← biggest reuse: Users, Services, Categories, Bookings all render tables
│   │       ├── StatCard.tsx      # dashboard tiles — mapped over the metrics
│   │       ├── StatusBadge.tsx   # booking status pill in the bookings table
│   │       ├── PageHeader.tsx    # title + primary action — every page
│   │       ├── ConfirmDialog.tsx # reused for every destructive action (required confirmations)
│   │       └── FormModal.tsx     # create/edit shell reused by Services & Categories forms
│   ├── hooks/                    # useUsers, useServices, useBookings (React Query — reused across pages)
│   ├── lib/
│   │   ├── api.ts                # fetch wrapper, attaches Bearer token from localStorage
│   │   └── auth.ts               # token storage + guard
│   └── types/
├── .env.local / .env.example     # NEXT_PUBLIC_API_URL
├── tailwind.config.ts
├── next.config.js
└── package.json
```

**Biggest reuse win:** `DataTable` — four admin pages are "a table of rows with row actions." Written once as `<DataTable columns={…} data={…} />`, each page passes its columns instead of hand-building a fourth table. `ConfirmDialog` similarly wraps every delete/deactivate so the confirm-before-destructive-action rule lives in one component.

---

## Reusability principles (the "why")

1. **One source per concern.** A status color, a pagination helper, an auth check — defined once, imported everywhere. Change it in one place, it changes everywhere.
2. **`map` loops, components render.** Lists never inline their item markup; they map over data into a reusable card.
3. **Two-tier components.** Generic primitives (`ui/`) stay app-agnostic; app-aware composites (`domain/`/`shared/`) build on them. Prevents a generic Button from secretly depending on booking data.
4. **Hooks are reuse too.** Data-fetching lives in `useX` hooks, not copied `useEffect` blocks per screen.
5. **Thin screens/controllers.** Screens compose; controllers delegate to services. The reusable pieces do the work.
6. **Folders only exist when filled** (ponytail/YAGNI) — `types/`, `components/domain/` appear when there's a second use, not pre-scaffolded empty.

> Empty scaffolding is not created up front. The tree above is the *target*; a folder is added the moment a second reuse justifies it, so the structure documents intent without shipping empty directories.
