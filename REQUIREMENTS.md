# Requirements Summary — On-Demand Service Application

Source: `Full Stack Developer Assignment.pdf` (Full Stack Developer take-home assignment), plus decisions made during planning.

## 1. Business Goals

- Demonstrate full-stack capability across mobile, web admin, backend API, and database design in a single cohesive product.
- Prove ability to use modern tooling (including AI-assisted development) to move fast without sacrificing structure or readability.
- Ship a working three-sided marketplace — customer, service provider, admin — modeled on Urban Company / Uber-for-services, not just a UI mockup.
- Optimize for **completeness of core flows** over polish or scope creep — a fully working booking loop beats a half-built feature list.

## 2. Functional Overview

The system is a three-sided marketplace connecting **customers** who need a service done, **providers** who perform services, and an **admin** who runs the platform. It's built as three applications sharing one backend:

- **Customer & Provider mobile app** (React Native/Expo, one codebase, role-aware) — customers discover services, choose a provider, and book a time slot; providers see incoming booking requests tied to them, accept or reject them, and manage when they're available.
- **Admin panel** (Next.js) — staff manage the user base, the service catalog (categories + services + pricing), and oversee/override bookings, backed by a simple activity dashboard.
- **Backend API** (Node.js + TypeScript + MySQL) — the single source of truth both frontends talk to. Owns authentication, authorization (role-based: customer/provider/admin), and all data.

The core loop the whole system exists to support: *a customer finds a service → picks a provider who offers it → books a date/time → the provider accepts or rejects → the booking's status is visible to the customer and admin throughout.* Everything else (catalog management, user management, availability, dashboard) exists to support or oversee that loop.

## 3. User Needs

**Customer**
- Find and understand available services (what's offered, at what price).
- Book a service for a specific date/time without friction.
- Know the status of a booking at any time (did anyone accept it? is it done?).
- Manage basic profile info.

**Service Provider**
- See job requests relevant to them and decide to accept or reject.
- Control their own availability so they aren't offered jobs they can't take.
- Avoid ambiguity about which jobs are theirs vs. still open.

**Admin**
- Oversee and manage the full set of users (customers + providers).
- Control the service catalog: categories, individual services, pricing.
- Monitor and intervene on bookings (view status, update if needed).
- Get an at-a-glance operational view (counts: users, bookings) without digging through raw data.

## 4. Detailed Feature List

### 4.1 Customer app (mobile)
| Feature | Description | Priority |
|---|---|---|
| Registration | Sign up with name, email, password, phone | Must |
| Login | Email + password, returns JWT | Must |
| Service browsing | List services, grouped/filterable by category | Must |
| Service detail | Price, duration, description, list of providers offering it | Must |
| Provider selection | Pick a specific provider from those offering the service | Must |
| Booking creation | Choose date/time, submit booking to chosen provider | Must |
| Booking history | List of all own bookings with status | Must |
| Booking detail | Single booking's full info (service, provider, time, status) | Should |
| Cancel booking | Customer cancels their own booking while it is still PENDING or ACCEPTED | Must |
| Profile view/edit | View & edit name/phone | Must |
| Status-change notification | Local (on-device) notification when a booking's status changes | Should |

### 4.2 Provider app (mobile, role-aware)
| Feature | Description | Priority |
|---|---|---|
| Job list | Bookings assigned to this provider, split by status | Must |
| Accept job | Move a pending booking to accepted (PENDING → ACCEPTED) | Must |
| Reject job | Move a pending booking to rejected (PENDING → REJECTED) | Must |
| Start job | Mark an accepted job as started (ACCEPTED → IN_PROGRESS) | Must |
| Mark complete | Mark an in-progress job as done (IN_PROGRESS → COMPLETED) | Must |
| Availability editor | Set weekly available time slots | Must |
| Job detail | Full booking info incl. customer contact | Should |

### 4.3 Admin panel (web)
| Feature | Description | Priority |
|---|---|---|
| Admin login | Separate auth check for `ADMIN` role | Must |
| User list & detail | View customers/providers, see their booking history | Must |
| Deactivate/reactivate user | Soft-disable a user without deleting their records | Should |
| Category CRUD | Create/edit/remove service categories | Must |
| Service CRUD | Create/edit/remove services incl. price & duration | Must |
| Booking list & filters | View all bookings, filter by status/date/user | Must |
| Booking status override | Change any booking's status regardless of assignment | Must |
| Dashboard | User count, booking count, bookings-by-status breakdown | Must |

### 4.4 Backend / platform
| Feature | Description | Priority |
|---|---|---|
| JWT auth | Login issues signed JWT; protected routes verify it | Must |
| Role-based access control | Every route enforces allowed roles server-side | Must |
| Input validation | Every write endpoint validates its payload (zod) | Must |
| Consistent error responses | `{ error }` + correct status code, no stack traces leaked | Must |
| Seed script | Demo data: 1 admin, 2 providers, 2 customers, categories/services | Must |
| Password hashing | bcrypt, never stored/returned in plaintext | Must |

## 5. User Stories (per feature)

### 5.1 Customer app

**US-1 — Sign up / log in** *(covers 4.1 Registration, Login)*
As a customer, I want to create an account and log in, so that I can book services and see my own booking history.
- Sign-up requires name, email, password, phone; email must be unique.
- Password is hashed server-side, never stored or returned in plain text.
- Login with wrong credentials returns a clear error, not a generic 500.
- A successful login returns a JWT the app stores and sends on subsequent requests.
- Logging in as a `PROVIDER`-role account lands on the provider screens (5.2), not the customer screens.

**US-2 — Browse services** *(covers 4.1 Service browsing, Service detail)*
As a customer, I want to see the list of available services with pricing, so that I know what I can book and roughly what it costs.
- Services list shows name, category, price, and duration at minimum.
- List can be filtered/grouped by category.
- Only active/available services appear.

**US-3 — Book a service with a chosen provider** *(covers 4.1 Provider selection, Booking creation)*
As a customer, I want to pick a provider who offers a service and book them for a specific date/time, so that I have a concrete appointment.
- Selecting a service shows the list of providers who offer it (via `ProviderService`).
- Booking requires a future date/time — rejected client-side and server-side if in the past.
- On submit, a booking is created with status `PENDING` and is immediately visible in booking history.
- A failed submission (network/validation) shows an error and doesn't silently lose or duplicate the booking.

**US-4 — View booking history & status** *(covers 4.1 Booking history, Booking detail)*
As a customer, I want to see all my past and current bookings with their status, so that I know what's happening without contacting anyone.
- List shows every booking the customer created, newest first, with service, provider, date/time, and status.
- Status changes made by provider/admin are reflected on next refresh.

**US-5 — Manage profile** *(covers 4.1 Profile view/edit)*
As a customer, I want to view and edit my basic profile info, so that my contact details stay current.
- Can view/edit name and phone; email change out of scope for MVP.

**US-15 — Cancel my own booking** *(covers 4.1 Cancel booking)*
As a customer, I want to cancel a booking I no longer need, so that I'm not committed to an appointment I can't keep and the provider isn't left expecting me.
- A customer can cancel **only their own** booking, and **only while it is `PENDING` or `ACCEPTED`** (not once it's `IN_PROGRESS`, `COMPLETED`, `REJECTED`, or already `CANCELLED`).
- Cancelling sets status to `CANCELLED`; the change is visible to the assigned provider and admin.
- Attempting to cancel someone else's booking, or a booking past the allowed states, returns 403/400 — enforced server-side, not just hidden in the UI.

**US-14 — Get notified when a booking's status changes** *(covers 4.1 Status-change notification)*
As a customer, I want to be notified when my booking is accepted/rejected/updated, so that I don't have to keep manually reopening the app to check.
- When the app detects (on refetch) that a booking's cached status differs from what it last saw, it fires a local on-device notification (e.g. "Your Plumbing booking was rejected").
- Notification permission is requested once on first relevant use; if denied, the app still functions fully — it just silently skips the notification.
- Tapping the notification opens that booking's detail screen.
- **Known boundary, disclosed not hidden:** this only fires while the app is open or very recently backgrounded, because it's implemented as a local notification (mocked, per the assignment's own "Push notification setup (mocked)" bonus item), not a real backend-triggered push through FCM/APNs. A fully closed app will not receive it. See Technical Architecture and README for this limitation stated plainly.

### 5.2 Provider app (role-aware, same codebase as 5.1)

**US-6 — View job requests** *(covers 4.2 Job list, Job detail)*
As a provider, I want to see bookings customers have made with me, so that I know what work is waiting on my decision.
- "My Jobs" screen lists bookings where `providerId` = the logged-in provider, split into Pending / Accepted / Past.
- A provider never sees another provider's bookings (enforced server-side).

**US-7 — Accept / reject a job** *(covers 4.2 Accept job, Reject job)*
As a provider, I want to accept or reject a booking request, so that I only commit to jobs I can actually do.
- Accept moves status `PENDING → ACCEPTED`; reject moves it `PENDING → REJECTED`.
- Only the assigned provider (or an admin) can change a booking's status — a different provider gets a 403.
- The accept/reject decision itself is not reversible from the mobile app (admin can override).

**US-16 — Start and complete a job** *(covers 4.2 Start job, Mark complete)*
As a provider, I want to mark an accepted job as started and then completed, so that the customer can see the job through from booked to done.
- Start moves status `ACCEPTED → IN_PROGRESS`; complete moves it `IN_PROGRESS → COMPLETED`.
- Only the assigned provider (or an admin) can drive these transitions — a different provider gets a 403.
- Transitions must follow the order (can't complete a job that was never started); an out-of-order request returns 400.
- `COMPLETED` is the normal successful terminal state of a booking — this is the path that makes it reachable.

**US-8 — Manage availability** *(covers 4.2 Availability editor)*
As a provider, I want to set which hours/days I'm available, so that customers get an honest picture before booking me.
- Provider can view and edit their own availability slots (day + start/end time).
- Editing it never affects another provider's record.

### 5.3 Admin panel

**US-9 — Admin login** *(covers 4.3 Admin login)*
As an admin, I want a separate login, so that only authorized staff can reach the management screens.
- Only accounts with role `ADMIN` can obtain a valid session for the admin panel; a customer/provider JWT is rejected with 403 against admin routes.

**US-10 — Manage users** *(covers 4.3 User list & detail, Deactivate/reactivate)*
As an admin, I want to view and manage customers and providers, so that I can handle support issues or remove bad actors.
- List all users with role, email, and status.
- View a single user's detail including their bookings.
- Deactivate/reactivate a user (soft, not a hard delete that orphans bookings).

**US-11 — Manage services & categories** *(covers 4.3 Category CRUD, Service CRUD)*
As an admin, I want to create/edit/remove categories and services, so that the catalog customers see stays accurate.
- CRUD on categories and services; price and duration required on a service.
- Deleting a category/service in use by existing bookings doesn't corrupt booking history (soft-delete or block-if-referenced, not a hard cascade delete).

**US-12 — View & update booking status** *(covers 4.3 Booking list & filters, Booking status override)*
As an admin, I want to see all bookings and override status if needed, so that I can resolve disputes or fix mistakes.
- Full booking list, filterable by status/date/customer/provider.
- Admin can change any booking's status regardless of who it's assigned to.

**US-13 — Dashboard overview** *(covers 4.3 Dashboard)*
As an admin, I want a single-glance summary, so that I don't have to open multiple lists just to gauge platform activity.
- Shows total users and total bookings at minimum, ideally bookings-by-status breakdown.
- Numbers reflect live data, not stale cached counts.

## 6. Use Cases — Step-by-Step Workflows

### UC-1: New user registers and logs in
**Actor:** Customer or Provider · **Precondition:** none · **Postcondition:** user has an active session (JWT)
1. User opens the app, taps "Sign Up".
2. Enters name, email, password, phone; selects account type is implicitly `CUSTOMER` (providers are seeded/created by admin for this assignment's scope — see note below).
3. App sends `POST /api/auth/register`.
4. Backend validates input, checks email uniqueness, hashes password, creates the user.
5. Backend returns a JWT; app stores it and navigates to the home screen.
- **Alt flow (duplicate email):** backend returns 409, app shows "Email already in use."
- **Alt flow (login instead):** user with existing account taps "Log In", enters email/password, `POST /api/auth/login`, same JWT storage on success.

*Note: the assignment doesn't specify a self-serve "become a provider" flow — default assumption is provider accounts are created via the seed script / admin for this scope. Flag if you want customers to be able to apply/upgrade to provider status.*

### UC-2: Customer books a service with a chosen provider
**Actor:** Customer · **Precondition:** logged in · **Postcondition:** a `PENDING` booking exists, visible to both customer and provider
1. Customer opens Service List, browses/filters by category.
2. Taps a service → Service Detail screen shows description, price, duration, and providers offering it.
3. Taps a provider → sees provider info (name, maybe rating in future, availability hint).
4. Taps "Book", picks a date and time on the booking form.
5. Confirms → app sends `POST /api/bookings` with `serviceId`, `providerId`, `scheduledAt`.
6. Backend validates the slot is in the future and the provider actually offers that service, creates the booking with status `PENDING`.
7. App navigates to Booking History, new booking visible at the top.
- **Alt flow (past date picked):** form blocks submission client-side with inline error before hitting the API.
- **Alt flow (API rejects):** e.g. provider no longer offers the service — app shows the returned error, booking not created.

### UC-3: Provider works a job from request to completion
**Actor:** Provider · **Precondition:** logged in as `PROVIDER`, has ≥1 `PENDING` booking assigned · **Postcondition:** booking has advanced along `ACCEPTED → IN_PROGRESS → COMPLETED` (or ended at `REJECTED`)
1. Provider opens "My Jobs" → Pending tab.
2. Taps a job to see full detail (customer, service, date/time, address/notes).
3. Taps **Accept** or **Reject** → `PATCH /api/bookings/:id/status`. Backend verifies the requester is the assigned provider (403 if not) and the transition is valid (400 if not), updates status.
4. On accept, the job moves to the Accepted tab. When the provider arrives/begins, they tap **Start** (`ACCEPTED → IN_PROGRESS`); when the work is done, **Mark complete** (`IN_PROGRESS → COMPLETED`).
5. Each transition is the same endpoint with the next status; the customer sees each change (and gets the mocked notification, UC-7).
- **Alt flow (out-of-order action, e.g. Complete before Start):** backend rejects with 400; the app only shows the button for the currently-valid next transition, so this shouldn't normally be reachable from the UI.
- **Alt flow (job already actioned by a race, e.g. admin overrode it first):** backend returns the current state / a conflict error; app refreshes and shows the actual current status rather than applying a stale action.

### UC-3b: Customer cancels their own booking
**Actor:** Customer · **Precondition:** logged in, owns a booking that is `PENDING` or `ACCEPTED` · **Postcondition:** booking status is `CANCELLED`
1. Customer opens My Bookings → taps a booking that's still Pending or Accepted.
2. Taps **Cancel** (the button only shows for cancellable states).
3. Confirmation prompt → on confirm, app sends `PATCH /api/bookings/:id/status` with `CANCELLED`.
4. Backend verifies the requester **owns** the booking and it's in a cancellable state (403/400 otherwise), sets status to `CANCELLED`.
5. The provider sees it drop out of their active jobs; admin sees it as cancelled.
- **Alt flow (already `IN_PROGRESS`):** the Cancel button isn't shown; a direct API attempt returns 400 (only admin can cancel an in-progress job).

### UC-4: Admin adds a new service to the catalog
**Actor:** Admin · **Precondition:** logged in as `ADMIN`, at least one category exists · **Postcondition:** new service is live and bookable
1. Admin opens Services page, taps "New Service".
2. Fills name, description, category, price, duration.
3. Submits → `POST /api/services`.
4. Backend validates (admin-only route, required fields), creates the service.
5. Service now appears in the customer app's Service List immediately (no separate publish step).
- **Alt flow (no categories exist yet):** admin is prompted to create a category first (form disables submit until a category is selectable).

### UC-5: Admin overrides a booking status
**Actor:** Admin · **Precondition:** logged in as `ADMIN`, a booking exists · **Postcondition:** booking status changed, independent of the assigned provider's action
1. Admin opens Bookings page, filters/searches to find the relevant booking.
2. Opens the booking detail.
3. Changes status — driving a non-terminal booking forward (e.g. force-accept then start/complete a stuck job) or cancelling a non-terminal one. (Admin cannot resurrect a terminal booking — see §11; to undo a mistaken rejection the customer rebooks.)
4. `PATCH /api/bookings/:id/status` — backend allows the transition because the requester's role is `ADMIN` (bypasses the "must be the assigned provider" ownership check), but the same allowed-transition graph and terminal-state rule still apply.
5. Customer and provider both see the updated status next time they load their booking lists.

### UC-6: Provider sets weekly availability
**Actor:** Provider · **Precondition:** logged in as `PROVIDER` · **Postcondition:** availability slots saved
1. Provider opens "Availability" screen.
2. Sees a week view (Mon–Sun) with toggleable available/unavailable + time range per day.
3. Adjusts slots, taps Save.
4. App sends `PUT /api/providers/me/availability` with the full slot set.
5. Backend replaces the provider's stored availability with the new set.
- Note: for this scope, availability is informational (shown to customers) — it does not yet block booking creation outside those hours. That's a possible future enhancement, not required for MVP.

### UC-7: Customer gets a mocked local notification on status change
**Actor:** Customer · **Precondition:** the app has previously loaded a booking with status *X* · **Postcondition:** an OS-level notification is shown, if the app is running/recently active
1. A provider or admin changes a booking's status (UC-3 or UC-5).
2. The customer's app — in foreground, or backgrounded recently enough for a refetch to still fire — reloads bookings via React Query (refetch-on-focus / interval).
3. The client compares each booking's freshly-fetched status against the status it had cached before the refetch.
4. On a mismatch, the app calls Expo's local-notifications API to show a device notification (e.g. "Your Plumbing booking was rejected").
5. Tapping the notification deep-links to that booking's detail screen.
- **Alt flow (app fully closed, not recently running):** no notification fires. This is the disclosed boundary between this mocked implementation and a real push service (see US-14, Technical Architecture) — not a bug, a documented scope limit.

## 7. User Interface Requirements

### 7.1 Mobile app (customer + provider, role-aware)
Navigation: bottom tab bar, tabs differ by role.
- **Customer tabs:** Home (Services) · My Bookings · Profile
- **Provider tabs:** My Jobs · Availability · Profile

| Screen | Key elements | States to handle |
|---|---|---|
| Login / Sign Up | Email, password (+ name, phone on signup), submit button | Validation errors inline, loading spinner on submit, wrong-credentials error |
| Service List (customer) | Category filter, service cards (name, price, duration, image optional) | Loading skeleton, empty state ("no services yet"), error/retry |
| Service Detail | Description, price, duration, list of providers offering it | Empty state if no providers offer it yet |
| Book Service | Provider summary, time selection, confirm button (mobile uses tappable future-slot presets to stay cross-platform without a native date-picker dep; the **website** uses a native `datetime-local` picker) | Only a valid future date/time can be submitted; submit-in-progress state |
| My Bookings (customer) | List of bookings with status badge, sorted newest-first; Cancel action on `PENDING`/`ACCEPTED` items | Empty state ("no bookings yet" + CTA to browse services); confirm prompt before cancel |
| Booking Detail | Full booking info + status; Cancel button when cancellable | — |
| Profile | Name, phone (editable), email (read-only), logout button | Save-success confirmation |
| My Jobs (provider) | Tabs/segments: Pending / Accepted / In-Progress / Past; per-status action on the card — Accept/Reject (Pending), Start (Accepted), Mark complete (In-Progress) | Empty state per tab, optimistic update or spinner on each action; only the currently-valid action shows |
| Availability (provider) | Weekly grid, toggle + one start/end time per day, save button (the schema/API support multiple slots per day; the editor exposes one per day as a simplification), inline HH:MM/start<end validation | Save confirmation |

General mobile requirements: every list screen must have a loading, empty, and error state (not just the happy path); forms validate inline before hitting the API; role determines which tab set renders after login — no manual "switch mode" toggle needed; on first relevant use, the app requests notification permission with a plain-language rationale, and degrades silently (no nagging re-prompts) if denied.

### 7.2 Admin panel (Next.js, desktop-oriented web)
Navigation: sidebar (Dashboard, Users, Categories, Services, Bookings) + top bar with logged-in admin name/logout.

| Page | Key elements | States to handle |
|---|---|---|
| Login | Email, password, submit | Error on invalid creds, error on non-admin account attempting login |
| Dashboard | Stat cards (total users, total bookings, bookings-by-status) | Loading skeleton, zero-state (fresh install) |
| Users | Table (name, email, role, status), row → detail, deactivate toggle | Empty state, pagination if list is long |
| Categories | Table + create/edit modal or inline form | Validation errors, delete-blocked-if-in-use message |
| Services | Table (name, category, price, duration, active), create/edit form | Same as Categories, plus category dropdown sourced from live categories |
| Bookings | Table with filters (status, date range, customer/provider search), row → detail w/ status override control | Empty state for filtered results, clear "no results" vs "no bookings at all" distinction |

General admin requirements: usable at standard laptop widths (≥1280px) — full responsive/mobile support for the admin panel is not required for this scope; every mutating action (delete, deactivate, status override) has a confirmation step to avoid accidental clicks.

## 8. Data Requirements

### 8.1 Entity-Relationship Diagram

```mermaid
erDiagram
    SERVICE_CATEGORY ||--o{ SERVICE : contains
    SERVICE ||--o{ PROVIDER_SERVICE : "offered via"
    USER ||--o{ PROVIDER_SERVICE : offers
    USER ||--o{ BOOKING : "places (as customer)"
    USER ||--o{ BOOKING : "fulfills (as provider)"
    SERVICE ||--o{ BOOKING : "booked as"
    USER ||--o{ PROVIDER_AVAILABILITY : sets

    USER {
        int id PK
        string name
        string email UK
        string passwordHash
        string phone
        enum role "CUSTOMER, PROVIDER, ADMIN"
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }
    SERVICE_CATEGORY {
        int id PK
        string name UK
        string description
        boolean isActive
    }
    SERVICE {
        int id PK
        int categoryId FK
        string name
        string description
        decimal price
        int durationMinutes
        boolean isActive
    }
    PROVIDER_SERVICE {
        int providerId FK
        int serviceId FK
    }
    BOOKING {
        int id PK
        int customerId FK
        int providerId FK
        int serviceId FK
        datetime scheduledAt
        enum status "PENDING...CANCELLED"
        string address
        string notes
        datetime createdAt
        datetime updatedAt
    }
    PROVIDER_AVAILABILITY {
        int id PK
        int providerId FK
        int dayOfWeek
        string startTime
        string endTime
        boolean isAvailable
    }
```

`PROVIDER_SERVICE` is the associative entity resolving the many-to-many between providers (a `User` subset) and `Service`. `BOOKING` has two distinct relationships into `USER` — one as customer, one as provider — since a booking always references both.

### 8.2 Entities

**User**
| Field | Type | Constraints |
|---|---|---|
| id | INT | PK, auto-increment |
| name | VARCHAR(120) | required |
| email | VARCHAR(190) | required, unique |
| passwordHash | VARCHAR(255) | required, bcrypt hash — never returned in any API response |
| phone | VARCHAR(20) | required |
| role | ENUM(CUSTOMER, PROVIDER, ADMIN) | required, default CUSTOMER |
| isActive | BOOLEAN | default true (supports US-10 deactivate) |
| createdAt / updatedAt | DATETIME | auto-managed |

**ServiceCategory**
| Field | Type | Constraints |
|---|---|---|
| id | INT | PK |
| name | VARCHAR(100) | required, unique |
| description | TEXT | nullable |
| isActive | BOOLEAN | default true (supports US-11 soft-delete — a category in use is deactivated, not hard-deleted) |

> **Why a `role` enum on `User` instead of a separate `Roles` table** (the PDF lists "Roles" as an entity): there are exactly three fixed roles and no per-role attributes to store, so a lookup table would add a join and a foreign key for zero benefit. An enum is the idiomatic, normalized choice for a small closed set. If roles ever needed attributes (permissions, labels, hierarchy) a `Roles` table would earn its place — see `INTERVIEW_PREP.md` "single User table" reasoning.

**Service**
| Field | Type | Constraints |
|---|---|---|
| id | INT | PK |
| categoryId | INT | FK → ServiceCategory, required |
| name | VARCHAR(150) | required |
| description | TEXT | nullable |
| price | DECIMAL(10,2) | required, ≥ 0 |
| durationMinutes | INT | required, > 0 |
| isActive | BOOLEAN | default true (supports US-11 soft-delete) |

**ProviderService** (join table — which providers offer which services)
| Field | Type | Constraints |
|---|---|---|
| providerId | INT | FK → User (must have role=PROVIDER, enforced in app layer) |
| serviceId | INT | FK → Service |
| — | — | composite PK (providerId, serviceId) |

**Booking**
| Field | Type | Constraints |
|---|---|---|
| id | INT | PK |
| customerId | INT | FK → User (role=CUSTOMER) |
| providerId | INT | FK → User (role=PROVIDER), required — chosen at booking time |
| serviceId | INT | FK → Service |
| scheduledAt | DATETIME | required, must be future at creation time |
| status | ENUM(PENDING, ACCEPTED, REJECTED, IN_PROGRESS, COMPLETED, CANCELLED) | required, default PENDING |
| address | VARCHAR(255) | nullable |
| notes | TEXT | nullable |
| createdAt / updatedAt | DATETIME | auto-managed |

**ProviderAvailability**
| Field | Type | Constraints |
|---|---|---|
| id | INT | PK |
| providerId | INT | FK → User (role=PROVIDER) |
| dayOfWeek | TINYINT | 0–6 |
| startTime | VARCHAR(5) | "HH:MM" — stored as a string (regex-validated) rather than SQL TIME to avoid Prisma's TIME→DateTime mapping and timezone ambiguity for a wall-clock time |
| endTime | VARCHAR(5) | "HH:MM", must be > startTime (validated in the app) |
| isAvailable | BOOLEAN | default true |

### 8.3 Relationships
- `User` 1—N `Booking` (as customer) and 1—N `Booking` (as provider) — two separate FKs on the same table.
- `Service` N—M `User` (providers) via `ProviderService`.
- `ServiceCategory` 1—N `Service`.
- `User` (provider) 1—N `ProviderAvailability`.
- Role correctness (`providerId` must reference a user with role=PROVIDER, `customerId` a CUSTOMER) is a business rule enforced at the application layer — MySQL FKs alone can't conditionally check role.

### 8.4 Indexing / integrity notes
- Unique index on `User.email`.
- Index on `Booking.customerId`, `Booking.providerId`, `Booking.status` — these are the columns every list/filter query (US-4, US-6, US-12) hits.
- Soft-delete via `isActive` on `User`, `Service`, **and `ServiceCategory`** rather than hard `DELETE`, so historical bookings/services never point at a vanished row (per US-10, US-11 acceptance criteria).

## 9. System Overview

Three deployable units, one shared backend, deliberately a monolith (no microservices, no message queue, no websockets) — that's the correct scale for this scope, not a shortcut taken under pressure.

```mermaid
graph LR
  subgraph Clients
    M[Mobile App<br/>Expo / React Native<br/>Customer + Provider, role-aware]
    A[Admin Panel<br/>Next.js]
  end
  subgraph Server
    API[Backend API<br/>Node.js + TypeScript + Express]
    DB[(MySQL<br/>via Prisma)]
  end
  M -- REST + JWT Bearer --> API
  A -- REST + JWT Bearer --> API
  API -- Prisma Client --> DB
```

- **Actors:** Customer, Provider, Admin — all authenticate against the same `User` table via `role`, not separate systems.
- **Data flow:** both clients talk only to the backend API; neither talks to MySQL directly, and neither talks to each other. Status changes (e.g. provider accepts a job) become visible to the customer via the customer app re-fetching (React Query refetch-on-focus), not a push/websocket mechanism — acceptable latency for this scope (see Performance Requirements).
- **Single source of truth:** the backend + MySQL. Both frontends are thin — they hold no business logic that isn't re-validated server-side (see Security Requirements).

## 10. Technical Architecture

**Backend**
- Layered structure: `routes → controllers → services → Prisma`. Routes wire HTTP verbs/paths, controllers handle req/res + call services, services hold business logic, Prisma is the only layer that touches SQL.
- Express + TypeScript. `zod` schemas validate every write request at the controller boundary before it reaches a service.
- Centralized error-handling middleware — services throw typed errors (`NotFoundError`, `ForbiddenError`, etc.), one middleware maps them to `{ error }` + the right HTTP status, so no controller hand-rolls its own try/catch/status logic.
- Auth middleware: `requireAuth` (verifies JWT, attaches `req.user`) + `requireRole([...])` (403s if role doesn't match) — composed per-route, not duplicated per-controller.
- **Function-based, not class-based**, throughout routes/controllers/services: each layer is plain exported functions grouped into per-resource modules (e.g. `booking.service.ts` exports `createBooking`, `acceptBooking`, ...), no service/controller classes. Nothing in this layer has internal state worth protecting behind `this` — a class would just add constructor/instantiation ceremony for zero benefit, and functions compose and import more freely (take exactly the one you need, no object graph to stand up first). Matches the rest of the stack, which is function-based already: Express middleware, Prisma Client calls, and React/React Native function components on both frontends. **Exception:** custom error types (`NotFoundError`, `ForbiddenError`, etc. extending `Error`) are classes — that's a correct use, representing a typed value for `instanceof` checks in the centralized error handler, not encapsulated behavior.

**Type & interface strategy**
- **Single source of truth per boundary; derive, don't duplicate.** Input contracts are `zod` schemas with `z.infer` for the compile-time type (in `validators/`); entity types are **Prisma-generated** (`@prisma/client`) — never re-declared by hand; response projections are derived (`Omit`/`Pick`, e.g. `PublicUser = Omit<User, 'passwordHash'>` in `domain/`) so "never return the hash" is enforced at the type level; cross-cutting contracts are hand-written only where nothing else owns them (`AuthUser`, `PageParams` in `types/`).
- **A function's signature is its interface.** No standalone `interface IBookingService`/`IUserRepository` — in a function-based design the exported function type already *is* the contract; a one-implementation interface is ceremony. **Services depend on Prisma's typed client directly** (Prisma *is* the data-access abstraction) — no repository-interface/DI layer (YAGNI: one implementation, we never swap engine; testability comes from a test DB, not hand-rolled injection).
- SOLID mapping: **ISP** — narrow, purpose-specific types (`AuthUser` is id/role/email, not the whole `User`); **DIP** — each layer depends only on the signature of the layer below plus Prisma's stable client; **SRP** — each type has exactly one home.

**Auth strategy**
- Single JWT access token (HS256, 7-day expiry), no refresh-token pair. A refresh-token rotation flow is real complexity (extra endpoint, extra table or Redis for revocation, extra client logic) that buys nothing for a local-dev demo app with no real users at risk — re-login after a week is a fine tradeoff here. Flag if you want refresh tokens anyway (e.g. if this needs to look more "production" for evaluation).

**Frontend data layer**
- React Query for all server state on both admin and mobile — caching, refetch-on-focus, loading/error states come from it directly rather than hand-rolled `useEffect` fetching.
- No separate global client-state library (Redux/Zustand/Jotai) — React Query's cache plus local component state covers everything this app needs; adding one would be state management for its own sake.

**Admin panel**
- Next.js App Router, **Tailwind CSS with a small set of hand-written reusable components** (Button, Card, Input, Modal, DataTable, StatusBadge). *(Originally planned as shadcn/ui; hand-written because shadcn's generator is an interactive CLI — same two-tier reusability, fewer deps. Applies to both the admin panel and the customer website.)*
- Thin `fetch` wrapper attaches the Bearer token (from localStorage) and the base API URL to every call; React Query hooks wrap that per resource (`useServices`, `useBookings`, etc.).

**Mobile app**
- Expo + TypeScript, **React Navigation** (bottom tabs; tab set is chosen at runtime by `user.role` — no manual mode switch).
- **React Native `StyleSheet` + a shared `theme.ts`** for styling (colours, spacing, per-status colours in one place). *(Originally planned as NativeWind; StyleSheet is zero-config and works on native and web — the app also runs on web via react-native-web — whereas NativeWind's babel/metro config couldn't be verified without a device.)*
- Axios + AsyncStorage for the token, mirrored against the same API base pattern as the admin panel.

**Notifications (mocked, per assignment scope)**
- `expo-notifications` for local, on-device notifications — not a real push service (no FCM/APNs wiring, no backend push calls, no device-token registration/storage).
- Mechanism is entirely client-side: React Query keeps the previously-fetched bookings in cache; on each refetch, a comparison pass diffs new vs. cached status per booking, and any mismatch triggers a local notification. No new backend endpoint or schema change is needed for this — the backend doesn't know or care that notifications exist.
- Deliberate boundary: only fires while the app is foregrounded or recently backgrounded (refetch-on-focus/interval still running). A fully closed app receives nothing. This is the honest meaning of "mocked" here, not a bug — see US-14 and UC-7.

**Uniform auth boundary**
- Every route requires a valid JWT **except** `POST /api/auth/register` and `POST /api/auth/login`. No separate "public browsing" tier for services/categories — simplifies the authorization model to one rule (valid token, correct role) instead of a mixed public/private matrix. Flag if you specifically want unauthenticated service browsing (e.g. to let someone window-shop before signing up).

**Environment config**
- Each app has its own `.env` (backend: `DATABASE_URL`, `JWT_SECRET`, `PORT`; admin: `NEXT_PUBLIC_API_URL`; mobile: `EXPO_PUBLIC_API_URL`). Real `.env` files gitignored; `.env.example` (keys only, no values) checked in so setup is copy-paste-able per the README.

## 11. Detailed Technical Requirements & Acceptance Criteria (per feature)

*(Combines the two requested sections — a requirement next to its own acceptance criteria is easier to verify against than the same content split across two distant sections.)*

**Auth**
- `POST /api/auth/register` — body `{name, email, password, phone}` → `201 {user, token}`.
  - AC: 400 if email malformed or password < 8 chars; 409 if email already registered; response never includes `passwordHash`.
- `POST /api/auth/login` — body `{email, password}` → `200 {user, token}`.
  - AC: 401 on wrong email or wrong password, with the *same* error message for both (don't reveal which one was wrong); 403 if the matched user has `isActive = false`.
- `GET /api/auth/me` → `200 {user}`.
  - AC: 401 if the Authorization header is missing, malformed, or the token is expired/invalid.

**Categories & Services**
- `GET /api/categories`, `GET /api/services` (list, filterable by `categoryId`).
  - AC: only rows with `isActive = true` returned; requires a valid JWT (any role) per the uniform auth boundary above.
- `POST/PUT/DELETE /api/categories`, `POST/PUT/DELETE /api/services` — admin-only.
  - AC: 403 for non-admin callers; 400 if `price < 0` or `durationMinutes <= 0` or `name` missing; delete on a service/category referenced by an existing booking does **not** hard-delete — it sets `isActive = false` instead and returns 200, never a destructive cascade.
- `GET /api/services/:id/providers`.
  - AC: 404 if the service doesn't exist or is inactive; returns `200 []` (not an error) if the service exists but no provider currently offers it; **providers with `isActive = false` are excluded** from the list — a deactivated provider is not bookable, so a customer can never create a booking that the provider can no longer log in to accept.

**Bookings**
- `POST /api/bookings` — body `{serviceId, providerId, scheduledAt, address?, notes?}` → `201 {booking}`, `status = PENDING`.
  - AC: 400 if `scheduledAt` is not in the future; 400 if `providerId` does not have a `ProviderService` row for `serviceId` (can't book a provider for a service they don't offer); **400 if the target provider has `isActive = false` or the service has `isActive = false`** — the "deactivated provider / soft-deleted service is not bookable" guarantee is enforced at creation, not only in the provider-list display; 401 if unauthenticated.
- `GET /api/bookings` (list, role-scoped).
  - AC: response set is derived from `req.user` server-side (customer → their own as customer, provider → their own as provider, admin → all) — a role/user filter passed in the query string is ignored, never trusted.
- `GET /api/bookings/:id` (single booking detail).
  - AC: returns the one booking with its service, provider, and customer summary; 404 if the id doesn't exist; 403 if the requester is neither the booking's customer, its assigned provider, nor an admin (same ownership rule as the list).
- `PATCH /api/bookings/:id/status` — body `{status}`. Single endpoint; who may drive which transition depends on the requester's role, the current status, and the target status (matrix below).
  - **Valid transitions and who may perform them:**
    - `PENDING → ACCEPTED` · `PENDING → REJECTED` — assigned **provider** (or admin)
    - `ACCEPTED → IN_PROGRESS` · `IN_PROGRESS → COMPLETED` — assigned **provider** (or admin)
    - `PENDING → CANCELLED` · `ACCEPTED → CANCELLED` — the **customer** who owns the booking (or admin)
    - `IN_PROGRESS → CANCELLED` — **admin** only (a job already underway isn't customer-cancellable)
  - **Terminal states** `REJECTED`, `COMPLETED`, `CANCELLED` have **no** outgoing transitions — any status change on an already-terminal booking is a 400, **for every role including admin** (admin "override" means driving a booking forward or cancelling a non-terminal one — it does *not* mean reversing a terminal state; to undo a mistaken rejection, create a new booking).
  - AC: 403 if the requester's role/ownership doesn't permit the requested transition (e.g. a non-owner customer, an unassigned provider); 400 on any transition not in the list above (wrong order, e.g. `ACCEPTED→COMPLETED`; or any change out of a terminal state); 404 if the booking id doesn't exist. The rule is enforced server-side against `req.user`.
  - **Concurrency (ACID):** the write is a single **compare-and-set** — `updateMany({ where: { id, status: <expectedFrom> }, data: { status: <to> } })`, then assert exactly one row changed. This is atomic at the DB and safe under MySQL's default isolation without an interactive transaction — two concurrent submits can't both apply, because the second finds the status no longer matches `expectedFrom` and updates zero rows (→ 409/400). A read-then-write would race; this does not.

**Provider self-service** (role `PROVIDER` only)
- `GET/PUT /api/providers/me/availability`.
  - AC: 403 if the caller's role isn't `PROVIDER`; PUT validates `startTime < endTime` per slot and rejects overlapping slots on the same day; PUT replaces the full set atomically (not a partial patch) so the client always sends the complete week.
- `GET/PUT /api/providers/me/services` (which services this provider offers — populates `ProviderService`, the basis of the customer's provider-picking flow).
  - AC: 403 if not a `PROVIDER`; PUT is replace-all, atomic (`$transaction`); 400 if any `serviceId` is invalid or inactive.

**Users — self-service** (any authenticated role)
- `PATCH /api/users/me` — body `{name?, phone?}` → `200 {user}`. Backs US-5 (customer/provider edits own profile).
  - AC: updates only the authenticated caller's own record (id from `req.user`, never from the body); accepts only `name` and `phone` — `email`, `role`, `isActive`, `passwordHash` in the body are ignored/rejected; returns the public user (no `passwordHash`); 401 if unauthenticated.

**Admin — Users & Dashboard**
- `GET /api/users` (list), `POST /api/users` (admin creates a user with a chosen `role` — this is how providers/admins are created outside the seed), `PATCH /api/users/:id` (admin: `isActive` toggle only — not full profile editing, keeping the admin/user boundary narrow).
  - AC: all admin-only → 403 for non-admin; `POST` validates like register + accepts `role` (CUSTOMER/PROVIDER/ADMIN), 409 on duplicate email, never returns `passwordHash`; `PATCH` 404 for an unknown id.
  - Deactivating a **provider** removes them from `GET /services/:id/providers` and blocks new bookings against them, but does **not** auto-cancel their existing `PENDING`/`ACCEPTED` bookings — those surface to the admin in the bookings list, where the admin **cancels** them (a stranded customer then rebooks another provider). (Reassignment to a different provider is out of scope — there is no reassign endpoint; auto-cancel-on-deactivate is likewise a deliberate non-goal, since it would hide a state change the admin should make consciously.)
- `GET /api/admin/dashboard` → `{userCount, bookingCount, bookingsByStatus}`.
  - AC: 403 for non-admin; counts computed live per request (no caching layer) — correct at this data scale, and caching would be solving a performance problem that doesn't exist yet.

**Notifications (mobile, client-only)**
- No new API endpoint — implemented entirely in the mobile app via `expo-notifications` + a client-side diff against React Query's cached booking list (see Technical Architecture).
  - AC: a status transition detected on refetch fires exactly one local notification per transition (no duplicate firing on subsequent refetches of the same already-seen status); denied notification permission never blocks or errors the rest of the app; tapping a notification navigates to the correct booking's detail screen.

## 12. Performance Requirements

Scoped to what a local-dev demo app actually needs — not a load-tested production SLA (no deployment target is in scope, see Constraints).

- List endpoints (`services`, `bookings`, `users`) respond in well under a second against seeded demo data on local hardware — should feel instant when clicking through the app, not a formally benchmarked number.
- All list endpoints are paginated (`?page=&limit=`, default `limit=20`, max `100`) using Prisma's `skip`/`take` — one line to add now, and it removes an obvious scaling cliff even though seed data is small.
- **Known limitation (demo scope):** the frontends request `limit=100` and do status/date/search filtering client-side rather than driving server-side pagination controls. Correct at the seeded data scale; beyond ~100 rows of a given resource, a real page-through UI (and server-side filters) would be needed. Called out here rather than hidden.
- No N+1 query patterns: any list that needs related data (e.g. a booking's service name + provider name) uses Prisma `include`, never a query fired per row in a loop.
- Mobile lists use `FlatList` (virtualized), not `ScrollView` + `.map()`, so scroll performance doesn't degrade as booking history grows.
- No specific concurrent-user or requests-per-second target is defined — there's no real traffic to size against without a deployment, and inventing one would be a number with nothing behind it.

## 13. Security Requirements

- Passwords hashed with bcrypt (cost factor 10) — never logged, never included in any API response, at any endpoint.
- JWT signed with a secret from `.env` (never hardcoded, never committed — `.env.example` documents the variable name, not the value), 7-day expiry (see Technical Architecture for why no refresh token).
- Every route requires a valid, non-expired JWT except `register`/`login` (the uniform auth boundary from Technical Architecture) — enforced by shared middleware, not re-implemented per route.
- RBAC enforced in backend middleware on every protected route, keyed off `req.user.role` as decoded from the verified JWT — **never** a role field trusted from the request body, which would let any client just claim to be an admin.
- Every write endpoint validates its payload with `zod` before touching the database — rejects unexpected fields, wrong types, and out-of-range values (e.g. negative price) at the boundary.
- SQL injection is a non-issue in practice: Prisma parameterizes all generated queries, and this project has no raw SQL escape hatches.
- CORS restricted to an explicit allowlist (the admin panel's dev origin, the Expo dev server) — not `*`.
- Secrets: every app's real `.env` is gitignored; `.env.example` (keys only) is committed so setup is reproducible without leaking anything.
- **Explicitly out of scope** for this assignment (flag if you want any added): rate limiting on auth endpoints, refresh-token rotation/revocation, 2FA, audit logging, HTTPS (local dev is plain HTTP — HTTPS is a deployment-time concern and there's no deployment target in scope).

## 14. Constraints

**Mandated tech stack** (not optional per the assignment doc):
- Frontend: TypeScript, React Native (mobile), Next.js (admin/web), React Query (server state).
- Backend: Node.js + TypeScript, **MySQL** (database engine is fixed — the *framework* and *ORM vs raw SQL* are the only free choices).

**Environment constraints (this machine, by user preference)**
- No Docker, no containerization — native Windows dev only.
- No cloud dependencies for local dev — MySQL runs as a portable, no-install binary (already set up: `D:\dev\_runtime\mysql`, port 3306).
- Keep tooling minimal — no monorepo build system (Turborepo/Nx) for 3 plain sibling folders.

**Scope constraints**
- Original assignment framing is a 48-hour take-home — used here as a signal to keep scope tight, not as a hard clock.
- Bonus items (mocked payments, live demo) are optional — deprioritized until core flows work end-to-end. **Now committed as deliverables** (per explicit request / the assignment's Bonus section): mocked push notification (US-14/UC-7 — already core), unit/integration tests (the backend Jest+supertest gate suite, BUILD_PLAN Phase 1), and **deployment instructions** (`DEPLOYMENT.md`, BUILD_PLAN Chunk 4.4).
- **Next.js customer website** ("Website same as mobile app features" — a PDF *plus point* and named in the required stack line "Next.js (admin panel & website)"): **consciously deferred**, not dropped. It re-skins the same customer flows (browse → pick provider → book → history) already built on mobile, over the same backend, reusing the admin panel's Next.js + React Query + API-client setup. Built only after all three core apps + committed bonuses are solid (a Phase-5 stretch). Flagged here so its absence is a deliberate scope call, not an oversight.

## 15. Decisions (finalized)

- **Booking-to-provider assignment**: customer picks a specific provider at booking time (browses providers who offer that service, books one directly). That provider then accepts/rejects. Requires a `ProviderService` link (which providers offer which services) so the browse-by-service list is meaningful.
- **Provider UX surface**: same React Native app as customers, role-aware screens. Logging in as a `PROVIDER` swaps the customer's browse/book screens for "My Jobs" (accept/reject) and "Availability". One codebase, one app.
- **Admin panel session storage**: Bearer JWT in localStorage (not httpOnly cookie) — simplest option, and consistent with how the mobile app already stores its token (AsyncStorage), so the auth pattern is the same shape on both frontends.
- **Provider account creation**: public `POST /api/auth/register` may create a **`CUSTOMER` or `PROVIDER`** (chosen at signup — the mobile app's signup screen has a role selector). **`ADMIN` can never be self-registered** (the register schema's enum omits it). Admins (and providers, alternatively) are also created via the **seed script** and the **admin-only `POST /api/users`** endpoint. *(Updated from the earlier customer-only-signup decision at the user's request — a real "become a provider" flow now exists. A production version would add provider verification/approval before they're bookable; here a self-registered provider simply picks their offered services in the app.)*
- **Booking status-change notification**: implemented as a local (on-device) notification via `expo-notifications`, triggered by a client-side diff on refetch — not a real backend-triggered push (no FCM/APNs, no device-token storage). Chosen over leaving it as a pure bonus item because "provider rejects, customer has zero signal" was a real UX gap; chosen over building real push infra because that's genuinely more infrastructure than this scope justifies. See US-14, UC-7, and Technical Architecture.
- **Booking lifecycle — full loop**: a booking runs `PENDING → ACCEPTED → IN_PROGRESS → COMPLETED` (the happy path), with `REJECTED` and `CANCELLED` as the off-ramps. The **provider** drives accept/reject/start/complete (US-7, US-16); this makes `COMPLETED` an actually-reachable success state rather than an orphan enum value. See §11 for the full transition matrix and §9 state diagram (DIAGRAMS #9).
- **Cancellation**: a **customer** may cancel *their own* booking while it is `PENDING` or `ACCEPTED`; an **admin** may cancel any non-terminal booking (`PENDING`/`ACCEPTED`/`IN_PROGRESS`). Chosen over admin-only cancel because a customer stuck with an unwanted appointment shouldn't have to email support. Terminal states can't be cancelled. See US-15 and §11.
- **Deactivated provider**: excluded from bookable provider lists **and** rejected at booking creation (§11 `POST /api/bookings`) — no new bookings either way. Existing bookings are left for the admin to **cancel** (not reassign — no reassign endpoint exists) rather than auto-cancelled, so status changes stay explicit and admin-visible. See §11 `PATCH /api/users/:id`.
- **Booking status concurrency (ACID)**: status transitions use a **compare-and-set** (`updateMany` guarded by the expected current status), not read-then-write — atomic and race-safe under MySQL's default isolation without an interactive transaction. See §11 `PATCH /api/bookings/:id/status`.
- **Self profile update**: `PATCH /api/users/me` (name/phone only) backs US-5 for both customer and provider; admins edit only `isActive` on others via `PATCH /api/users/:id`. See §11.
