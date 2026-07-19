# Diagrams — On-Demand Service Application

Visual companion to `REQUIREMENTS.md`. All diagrams are Mermaid (render on GitHub, or in VS Code with the *Markdown Preview Mermaid Support* extension). Organized by the three diagram families — **Structure**, **Behavior**, **Data** — plus **Actor-level**.

Since this project's backend is function-based (not OOP), there is no class diagram. The structural role a class diagram plays in an OOP app is filled here by the **ERD** (the domain model lives in the schema) plus the **module-dependency diagram** (how the code layers). Behavior and data diagrams are paradigm-agnostic and used freely.

| # | Diagram | Family | Answers the question |
|---|---|---|---|
| 1 | Use-case | Actor-level | Who can do what? |
| 2 | System architecture | Structure | What are the deployable pieces? |
| 3 | Module-dependency / layering | Structure | How is the backend code organized? |
| 4 | ERD | Data | How is the data shaped? |
| 5 | Data Flow Diagram (L1) | Structure (functional) | How does data move between processes & stores? |
| 6 | Sequence — booking creation | Behavior | What calls what, in what order? |
| 7 | Sequence — accept/reject + notification | Behavior | ″ |
| 8 | Sequence — auth (register/login) | Behavior | ″ |
| 9 | State machine — booking lifecycle | Behavior | What states can a booking be in? |
| 10 | Activity / flowchart — booking validation | Behavior | What's the control flow through the checks? |

---

## 1. Use-Case Diagram *(Actor-level)*
Actors and the use cases each can perform (maps to REQUIREMENTS §5 user stories / §6 use cases).

```mermaid
graph LR
    Customer(("👤 Customer"))
    Provider(("🔧 Provider"))
    Admin(("🛡️ Admin"))

    subgraph System["On-Demand Service Platform"]
        A0(["Register"])
        A1(["Login"])
        A2(["Browse Services"])
        A3(["Book a Service"])
        A4(["View Booking History"])
        A5(["Manage Profile"])
        A14(["Cancel Own Booking"])
        A9(["Receive Status Notification"])
        A6(["View Job Requests"])
        A7(["Accept / Reject Job"])
        A15(["Start / Complete Job"])
        A8(["Manage Availability"])
        A10(["Manage Users"])
        A11(["Manage Services & Categories"])
        A12(["Override Booking Status"])
        A13(["View Dashboard"])
    end

    Customer --- A0
    Customer --- A1
    Customer --- A2
    Customer --- A3
    Customer --- A4
    Customer --- A5
    Customer --- A14
    Customer --- A9
    Provider --- A1
    Provider --- A6
    Provider --- A7
    Provider --- A15
    Provider --- A8
    Admin --- A1
    Admin --- A10
    Admin --- A11
    Admin --- A12
    Admin --- A13
```

> **Node IDs** use an `A` prefix (`A0…A15`) purely to avoid confusion with the `UC-1…UC-7` *use-case numbers* in REQUIREMENTS §6, which are a different numbering. The labels are what matter.
>
> **Auth asymmetry (deliberate):** only **Customers** self-**register**. **Providers** and **Admins** don't self-register — they're created via the seed script / by an existing admin — but all three **log in**. (See REQUIREMENTS §15 "Provider account creation" and UC-1 note.)

---

## 2. System Architecture *(Structure)*
The deployable units and how they talk (also in REQUIREMENTS §9).

```mermaid
graph LR
    subgraph Clients
        M["📱 Mobile App<br/>Expo / React Native<br/>Customer + Provider, role-aware"]
        A["🖥️ Admin Panel<br/>Next.js"]
    end
    subgraph Server
        API["⚙️ Backend API<br/>Node.js + TypeScript + Express"]
        DB[("🗄️ MySQL<br/>via Prisma")]
    end
    M -- "REST + JWT Bearer" --> API
    A -- "REST + JWT Bearer" --> API
    API -- "Prisma Client" --> DB
```

---

## 3. Module-Dependency / Layering Diagram *(Structure — the functional analog to a class diagram)*
How backend code is organized into layers, and which module depends on which. The direction of arrows is the direction of dependency: `routes` depend on `controllers`, which depend on `services`, which depend on `prisma`. Cross-cutting modules (errors, helpers, middleware) are pulled in where needed.

```mermaid
graph TD
    subgraph Clients
        Mobile["📱 Mobile App"]
        AdminUI["🖥️ Admin Panel"]
    end

    subgraph Backend["Backend API (function-based modules)"]
        direction TB
        Routes["routes/*.route.ts<br/>(HTTP verb + path wiring)"]
        MW["middleware/<br/>requireAuth · requireRole · validate · errorHandler"]
        Ctrl["controllers/*.controller.ts<br/>(req/res, calls services)"]
        Svc["services/*.service.ts<br/>(business logic)"]
        Prisma["prisma client<br/>(only layer touching SQL)"]
        Errors["errors/*.ts<br/>NotFoundError · ForbiddenError · ValidationError<br/>(the one place classes ARE used)"]
        Helpers["lib/*.ts<br/>paginate · hashPassword · signJwt · assertRole"]
    end

    DB[("🗄️ MySQL")]

    Mobile -->|HTTP + JWT| Routes
    AdminUI -->|HTTP + JWT| Routes
    Routes --> MW
    MW --> Ctrl
    Ctrl --> Svc
    Svc --> Prisma
    Prisma --> DB
    Ctrl -. throws .-> Errors
    Svc -. throws .-> Errors
    Errors -. caught by .-> MW
    Ctrl --> Helpers
    Svc --> Helpers
```

---

## 4. Entity-Relationship Diagram *(Data — the primary structural model for this app)*
Mirrors REQUIREMENTS §8.1 (kept here so this file is a complete standalone visual reference; the schema is stable, low drift risk).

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

---

## 5. Data Flow Diagram — Level 1 *(Structure — the classic "structured/functional analysis" diagram)*
External entities `[/…/]`, processes `((n.0 …))`, data stores `[(…)]`. Shows *data moving through transformations*, independent of code structure — this is the diagram historically paired with function-oriented decomposition.

```mermaid
graph LR
    Customer[/Customer/]
    Provider[/Provider/]
    Admin[/Admin/]

    P1((1.0<br/>Authenticate))
    P2((2.0<br/>Manage<br/>Catalog))
    P3((3.0<br/>Create<br/>Booking))
    P4((4.0<br/>Process Job<br/>Decision))
    P5((5.0<br/>Report /<br/>Dashboard))
    P6((6.0<br/>Manage<br/>Availability))

    DS1[(D1 Users)]
    DS2[(D2 Services & Categories)]
    DS3[(D3 Bookings)]
    DS4[(D4 Provider Availability)]

    Customer -->|credentials| P1
    Provider -->|credentials| P1
    Admin -->|credentials| P1
    P1 -->|verify / store| DS1
    P1 -->|JWT| Customer

    Admin -->|service / category data| P2
    P2 -->|CRUD| DS2

    Customer -->|service + provider + time| P3
    DS2 -->|offering check| P3
    DS4 -->|availability hint, display only, not a gate| P3
    P3 -->|write PENDING| DS3

    Provider -->|accept / reject / start / complete| P4
    Customer -->|cancel own| P4
    Admin -->|override / cancel| P4
    P4 -->|update status| DS3
    P4 -->|status change| Customer

    Provider -->|weekly slots| P6
    P6 -->|store slots| DS4

    Admin -->|request| P5
    DS1 -->|counts| P5
    DS3 -->|counts| P5
    P5 -->|metrics| Admin
```

> **DS4 note:** Provider Availability is written by process 6.0 (Manage Availability) and read by 3.0 only as a **display hint** — it does **not** gate booking creation (availability is informational for this scope, per REQUIREMENTS UC-6). The enforced gate on booking is the offering-check from D2.

---

## 6. Sequence Diagram — Booking Creation *(Behavior)*
The request flowing through the function-based layers over time (maps to UC-2). Participants are **modules/functions**, not object instances — which is exactly why a sequence diagram fits function-based code so naturally.

```mermaid
sequenceDiagram
    actor C as Customer
    participant M as Mobile App
    participant R as bookings.route
    participant MW as requireAuth
    participant Ctrl as bookings.controller
    participant Svc as booking.service
    participant DB as Prisma / MySQL

    C->>M: pick service, provider, date/time
    M->>M: validate future date (client-side)
    M->>R: POST /api/bookings + JWT
    R->>MW: verify token
    MW-->>R: req.user attached
    R->>Ctrl: createBooking handler
    Ctrl->>Ctrl: zod validate body
    Ctrl->>Ctrl: check scheduledAt is in the future (server-side re-check)
    alt scheduledAt not in the future
        Ctrl-->>M: 400 { error: date must be in the future }
    else valid date
        Ctrl->>Svc: createBooking(dto, user)
        Svc->>DB: find ProviderService(provider, service)
        alt provider does not offer service
            DB-->>Svc: none
            Svc-->>Ctrl: throw ValidationError
            Ctrl-->>M: 400 { error }
        else valid
            Svc->>DB: insert booking (status = PENDING)
            DB-->>Svc: booking row
            Svc-->>Ctrl: booking
            Ctrl-->>M: 201 { booking }
            M-->>C: shown at top of My Bookings
        end
    end
```

> The client-side future-date check (step 2) is a UX convenience; the **server re-checks** it anyway (never trust the client) — the two checks are intentional, not redundant.

---

## 7. Sequence Diagram — Accept/Reject + Mocked Notification *(Behavior)*
The provider's decision (UC-3) and how the customer learns about it via the client-side-diff local notification (UC-7). Note the notification is triggered by the *customer app's* refetch, not a backend push. The **same shape** covers every status transition on `PATCH /bookings/:id/status` — provider start/complete, and customer/admin cancel — only the target status and the authorization check differ.

```mermaid
sequenceDiagram
    actor P as Provider
    participant PM as Provider App
    participant API as Backend API
    participant DB as MySQL
    participant CM as Customer App
    actor C as Customer

    P->>PM: tap Accept / Reject
    PM->>API: PATCH /api/bookings/:id/status + JWT
    API->>API: requireAuth + is-assigned-provider check
    alt not the assigned provider
        API-->>PM: 403 Forbidden
    else authorized
        API->>API: validate status transition
        API->>DB: update booking status
        DB-->>API: updated booking
        API-->>PM: 200 { booking }
    end

    Note over CM,C: later — customer app foregrounded / recently active
    CM->>API: GET /api/bookings (React Query refetch-on-focus)
    API->>DB: read customer's bookings
    DB-->>API: bookings
    API-->>CM: bookings
    CM->>CM: diff new status vs cached
    CM-->>C: 🔔 local notification "Your booking was rejected"
```

---

## 8. Sequence Diagram — Register / Login *(Behavior)*
Auth flow (UC-1). This shows the **register** path, which is **customer-only** (note `role = CUSTOMER` on insert). **Login** is the shared path used by all three roles — it's the same diagram minus the hash + insert steps: find user by email → verify password → sign JWT. Providers and admins only ever take the login path, since their accounts are seeded/admin-created.

```mermaid
sequenceDiagram
    actor U as User
    participant App as Client (Mobile / Admin)
    participant API as auth.controller
    participant Svc as auth.service
    participant DB as MySQL

    U->>App: enter name, email, password, phone
    App->>API: POST /api/auth/register
    API->>API: zod validate body
    API->>Svc: register(dto)
    Svc->>DB: find user by email
    alt email already exists
        DB-->>Svc: user
        Svc-->>App: 409 Conflict
    else new email
        Svc->>Svc: bcrypt.hash(password)
        Svc->>DB: insert user (role = CUSTOMER)
        DB-->>Svc: user
        Svc->>Svc: signJwt(user)
        Svc-->>App: 201 { user, token }
        App->>App: store token (AsyncStorage / localStorage)
        App-->>U: logged in → role-appropriate home
    end
```

---

## 9. State Machine — Booking Lifecycle *(Behavior)*
Every state a booking can hold and the only permitted transitions (enforces REQUIREMENTS §11 `PATCH /bookings/:id/status` rules). Terminal states are `REJECTED`, `COMPLETED`, `CANCELLED`.

```mermaid
stateDiagram-v2
    [*] --> PENDING: customer books
    PENDING --> ACCEPTED: provider accepts
    PENDING --> REJECTED: provider rejects
    PENDING --> CANCELLED: customer or admin cancels
    ACCEPTED --> IN_PROGRESS: provider starts job
    ACCEPTED --> CANCELLED: customer or admin cancels
    IN_PROGRESS --> COMPLETED: provider marks complete
    IN_PROGRESS --> CANCELLED: admin cancels
    REJECTED --> [*]
    COMPLETED --> [*]
    CANCELLED --> [*]

    note right of REJECTED: terminal
    note right of COMPLETED: terminal
    note right of CANCELLED: terminal
```

---

## 10. Activity / Flowchart — Booking Creation Validation *(Behavior)*
Control flow through the layered checks for `POST /api/bookings` — the decision points that decide 201 vs. which error (REQUIREMENTS §11 Bookings AC).

```mermaid
flowchart TD
    Start([Customer submits booking]) --> A{Date in future?<br/>client check}
    A -->|No| E1[Inline error, block submit] --> Start
    A -->|Yes| B[POST /api/bookings]
    B --> C{Valid JWT?}
    C -->|No| E2[401 Unauthorized]
    C -->|Yes| D{Body passes zod?}
    D -->|No| E3[400 Validation error]
    D -->|Yes| S{Date in future?<br/>server re-check}
    S -->|No| E5[400 Date must be in future]
    S -->|Yes| F{Provider offers<br/>this service?}
    F -->|No| E4[400 Invalid provider/service]
    F -->|Yes| G[Insert booking as PENDING]
    G --> H[201 Created]
    H --> I([Visible in My Bookings])
```
