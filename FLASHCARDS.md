# Interview Flashcards

Self-test format. Read the question, answer **out loud** before expanding. Don't skip straight to reading the answer — the point is recall under pressure, not recognition.

Sourced from the mock-interview session — the tightened/corrected versions, not the rough first drafts. New cards get appended as we cover more ground.

---

## Card 1 — Project walkthrough

**Q: Walk me through what you built — the 2-minute version.**

<details>
<summary>Reveal answer</summary>

**Skeleton (5 beats — memorize these, not the wording):**
1. What it is — services marketplace, like Urban Company / Uber-for-services
2. The shape — 3 clients, 1 shared backend, 1 shared MySQL database
3. Each client, one line — mobile (role-aware React Native/Expo, **one codebase**) · admin (Next.js) · backend (Node/TS/Express/Prisma/MySQL)
4. The glue — REST + JWT bearer token; React Query on both frontends for server state
5. The core loop + state machine — customer browses → picks a specific provider → books a date/time → provider accepts/rejects → status visible throughout. Booking is a state machine: `PENDING → ACCEPTED → IN_PROGRESS → COMPLETED`, with `REJECTED`/`CANCELLED` as off-ramps, **enforced server-side**.

**Full model answer:**
"It's a services marketplace — cleaning, plumbing, that kind of thing. Three roles: customer, provider, admin. Admin uses a Next.js web panel; customer and provider share one role-aware React Native app. All three connect to one shared backend and MySQL database over REST, authenticated with JWT. Backend is Express, Prisma, TypeScript. A customer picks a service, a specific provider, and a date/time, and requests a booking. The provider accepts or rejects it, then starts and completes the job. That whole flow is a state machine enforced on the server — pending, accepted, in progress, completed, with rejected and cancelled as exits — so who can move it and when is controlled by role, not just the UI."

</details>

---

## Card 2 — Accept-job flow (RBAC + concurrency)

**Q: Walk me through exactly what happens when a provider taps "Accept" on a job — the request, and every check the backend runs before the database updates.**

<details>
<summary>Reveal answer</summary>

**Skeleton (5 checkpoints):**
1. **Request** — `PATCH /bookings/:id/status` + JWT in `Authorization` header, body `{ status: 'ACCEPTED' }`
2. **Auth** — `requireAuth` verifies the JWT signature → decodes it → attaches `req.user` (401 if missing/invalid)
3. **Ownership** — is this *my* booking (assigned provider), or am I an admin? (403 if neither — a *different*, validly-logged-in provider still gets rejected)
4. **Transition validity** — is this move legal from the booking's *current* status per the allowed-transitions table? (400 if not — e.g. skipping a step)
5. **The write — compare-and-set, not a plain update** — `updateMany({ where: { id, status: 'PENDING' }, data: { status: 'ACCEPTED' } })`, then assert **exactly one row** was affected. If zero rows changed, the status didn't match what was expected anymore — someone else (e.g. an admin) already changed it a moment ago — so return a conflict instead of silently overwriting a state change you didn't know about.

**Why compare-and-set instead of read-then-write:** read-then-write is a race — two concurrent requests can both read `PENDING`, both decide the transition is valid, and the second one clobbers the first. Compare-and-set makes the check and the write **one atomic database operation**, so only one of the two racing requests can ever actually match and succeed.

</details>

---

## Card 3 — Why one `User` table, not three

**Q: Why model User as a single table with a `role` enum instead of separate Customer/Provider/Admin tables? What would make you reconsider?**

<details>
<summary>Reveal answer</summary>

**Four beats:**
1. **Shared fields** — all three roles share every field that matters for identity: name, email, password hash, phone. No benefit splitting identical columns three ways, and you'd need three separate auth implementations instead of one.
2. **Foreign keys get worse, not better** — `Booking.customerId` and `Booking.providerId` currently both point at one `User` table. Split into three tables and those FKs point at *different tables*; an admin's "list all users" screen needs a `UNION` across tables instead of one query.
3. **The correct pattern is already in the schema** — one identity table (`User`) + **extension tables** for role-specific data: `ProviderService` and `ProviderAvailability` hold provider-only data joined to `User`, instead of bloating `User` with columns that are null for every customer/admin.
4. **When you'd actually split them** — only if a role had substantially different **core** fields (not just extra relations) — not the case here.

**What a foreign key is (in case asked cold):** a column in one table that points to another table's primary key — models a relationship, and the database enforces it (can't insert a booking pointing at a customer id that doesn't exist; by default can't delete a user still referenced by a booking, which is part of why you soft-delete with `isActive` instead).

</details>

---

## Card 4 — Notification mechanism (client-side diff)

**Q: How does the customer actually find out a booking's status changed? Walk me through it technically, and name the honest limitation.**

<details>
<summary>Reveal answer</summary>

**Key concept to get straight first:** this is a **completely separate mechanism** from the booking state machine. The state machine (Card 2) is 100% server-side and already *finished* by the time this question starts — the provider's Accept already wrote `ACCEPTED` to the database. This question is about a *different, later, unrelated* problem: how does the customer's phone — which knows nothing happened — find out?

**Skeleton (4 beats):**
1. **No backend push at all** — no FCM, no APNs, no device tokens stored anywhere. Purely client-side.
2. **React Query refetches** the bookings list — on app focus, and on an interval.
3. **The diff** — before the fresh data overwrites the cache, compare each booking's new status against what was cached a moment ago. Mismatch (e.g. `PENDING` → `REJECTED`) = something changed since last look.
4. **On a mismatch**, fire a **local** on-device notification via `expo-notifications` (e.g. "Your Plumbing booking was rejected"). Tapping it deep-links to that booking's detail screen.

**Honest limitation:** only works while the app is **open or recently backgrounded** — enough for React Query's refetch-on-focus/interval to still be running. A fully-closed app has no live process to notice the diff, so nothing fires. Real push would need the OS to deliver it even when fully killed — device token registered at login, stored server-side, backend calling FCM/APNs on every status change. Deliberately not built for a local-dev take-home; disclosed as a scope boundary, not hidden as a bug.

**Analogy if you blank on stage:** it's like a shared Google Doc — a coworker edits it from their laptop (the state-machine write, done, over). You had the doc open in a stale tab; at some point you click back into it (app foregrounded) and it reloads and *you* notice it looks different now. The doc has no built-in "something changed!" alarm — your browser just reloads and you compare visually. Same idea, just automated.

</details>

---

## Card 5 — REST (concept)

**Q: What is REST?**

<details>
<summary>Reveal answer</summary>

An architectural style for APIs, built on:
- **Resources as nouns in URLs** — `/api/bookings`, not `/getBookings`
- **HTTP verbs as actions** — `GET` read, `POST` create, `PATCH`/`PUT` update, `DELETE` remove
- **Stateless** — the server remembers nothing about you between requests; every request carries everything needed (which is exactly why the auth token rides on *every* call, not just login)
- **Status codes mean something** — `200` ok, `201` created, `400` bad input, `401` not authenticated, `403` authenticated-but-not-allowed, `404` not found

</details>

---

## Card 6 — JWT Bearer token (concept)

**Q: What is a JWT bearer token, and how does the server use it?**

<details>
<summary>Reveal answer</summary>

**JWT** = JSON Web Token. On login, the server builds a token containing the user's id + role, **signs it** with a secret key, and returns it. The client stores it (AsyncStorage on mobile, localStorage on admin) and attaches it to every future request:

```
Authorization: Bearer <token>
```

"Bearer" is the scheme name — whoever *holds* the token is treated as authenticated as that user, no further proof needed. On each request the server **re-verifies the signature** (same secret → detects tampering) and pulls `id`/`role` off the decoded payload into `req.user` — no database lookup or session store needed per request.

**Why this matters for security:** the role inside the JWT was cryptographically signed by your own server at login time. A role field in the *request body* is just text the client wrote — it can say anything. That's why RBAC middleware only ever trusts `req.user.role` from the verified token, never a role value sent in the body or query string.

</details>

---

## Card 7 — Role-aware navigation (concept)

**Q: Mechanically, how does the mobile app decide which tabs to show a customer vs. a provider?**

<details>
<summary>Reveal answer</summary>

The JWT (and login response) carries `user.role` — `CUSTOMER`, `PROVIDER`, or `ADMIN`. At the root of the navigator, it's essentially one branch:

```
if (user.role === 'PROVIDER') → render <ProviderTabs /> (My Jobs · Availability · Profile)
else → render <CustomerTabs /> (Home · My Bookings · Profile)
```

Same login screen, same app binary — no "switch mode" toggle, no separate app. The tab bar that mounts after login is conditional on one field, decided **once, client-side, for UI convenience**. The actual security boundary (what data can be fetched/mutated) is enforced separately server-side, regardless of which tabs happen to be showing.

</details>

---

## Card 8 — Functions vs. classes (code style)

**Q: Why is the backend function-based instead of class-based? Isn't that less "enterprise"?**

<details>
<summary>Reveal answer</summary>

- You only need a class when something has to **remember things over time** (state) and act on it, OR when you have several versions of the same thing that **behave differently** (polymorphism — like different payment types).
- This project has neither. It's just: take input → ask the database → send an answer. Nothing to remember between calls.
- Making empty classes anyway isn't "more professional" — it's just extra unneeded steps (a constructor nobody uses).
- The rest of the stack (Express, Prisma, React) is already function-based — staying functional keeps **one consistent style** across the whole project.
- Classes ARE used, correctly, in one place: error types like `NotFoundError`. Because you need to check "what *type* of error is this?" and classes are good at that.
- Reusability: with functions, you grab just the one you need. With a class, you'd have to bring in the whole class to use one small part of it.

</details>

---

## Card 9 — Sensible use of AI tools

**Q: How do you know you actually understand the AI-generated code, and didn't just accept whatever it wrote?**

<details>
<summary>Reveal answer</summary>

- **Workflow**: planning docs got written *first* — requirements, diagrams, the booking state machine — and reviewed for consistency **before** any code got written.
- **Concrete proof**: that review caught real problems — e.g. a rule that both allowed *and* forbade cancelling an already-cancelled booking (it contradicted itself).
- **The real test**: can defend every non-trivial decision under questioning — which is exactly what this whole mock interview has been proving.
- Security-sensitive parts were reviewed by hand: JWT checks, role checks, password hashing, the safe-update (compare-and-set) pattern.
- **Honest split**: AI is fast at scaffolding and boilerplate. The architecture, the tradeoffs, and the security review are yours.

</details>

---

## Card 10 — JWT storage: localStorage vs. httpOnly cookie

**Q: Why store the JWT in localStorage instead of an httpOnly cookie? Isn't that an XSS risk?**

<details>
<summary>Reveal answer</summary>

- **Acknowledge the real risk**: an httpOnly cookie can't be read by JavaScript at all — safer. localStorage *can* be read by any script on the page — if there's an XSS bug anywhere, the token can be stolen.
- **Why localStorage anyway**: the mobile app has **no cookie option at all** (React Native has to use AsyncStorage). Using the same pattern on the web admin panel too means **one auth method across both apps**, instead of building two different ones.
- **What you'd do for real**: for a genuinely high-security production system, build separate cookie-based auth just for the web admin panel, since mobile's constraint doesn't force that choice there.
- **Cookies aren't risk-free either** — they trade XSS risk for CSRF risk, which needs its own defense (like `SameSite` cookies).

</details>

---

## Card 11 — Testing strategy

**Q: Why integration tests against a real test database instead of unit tests with a mocked Prisma client?**

<details>
<summary>Reveal answer</summary>

- A mock only tests **your assumptions** about how the database behaves. If your assumption is wrong, the mock just agrees with you anyway — it can't catch reality being different.
- What's actually worth testing here: **auth/role checks** (does a bad login get rejected?), the **booking state machine** (does an invalid status jump get blocked?), and the **safe-update race protection** (compare-and-set).
- Supertest makes real HTTP requests against your actual Express app — it tests the **whole stack end to end** (route → middleware → controller → service → database → response), not just one function in isolation.

</details>

---

## Card 12 — `any` vs `unknown`

**Q: What's the real difference between `any` and `unknown`?**

<details>
<summary>Reveal answer</summary>

- `any` — TypeScript **stops checking it completely**. You can do anything with it. Unsafe, avoid it.
- `unknown` — can hold anything too, but you **must check what it is** before using it. Safe version of `any`.
- **Use case:** `unknown` is used for untrusted things — like `catch (err: unknown)` in an error handler, before you know what type of error it actually is.

</details>

---

## Card 13 — The event loop

**Q: What does "the event loop" mean, in one simple sentence?**

<details>
<summary>Reveal answer</summary>

Node runs on **one thread**, but instead of waiting around for slow things (like a database call), it moves on to other work and comes back when the slow thing finishes.

**Use case:** 50 customers hit "book now" at the same second. Node doesn't need 50 threads — while one request waits on the database, it's already working on the next one.

</details>

---

## Card 14 — `PATCH` vs `PUT`

**Q: What's the difference between `PATCH` and `PUT`?**

<details>
<summary>Reveal answer</summary>

- `PUT` = **replace the whole thing** — send the complete object, it overwrites everything.
- `PATCH` = **update just part of it** — send only the fields you want to change.
- **Use case (yours):** `PUT /providers/me/availability` replaces the *entire* week's schedule at once. `PATCH /bookings/:id/status` changes just the one `status` field.

</details>

---

## Card 15 — Database index

**Q: What is an index, and why does it speed up queries?**

<details>
<summary>Reveal answer</summary>

An index is a lookup structure — like the index at the back of a book — that lets the database **jump straight to matching rows** instead of scanning every row one by one. It can be built on *any* column, even ones that repeat a lot (not just unique IDs — a `status` column with many repeats can still be indexed).

**Use case (yours):** `Booking.customerId`, `providerId`, and `status` are indexed, because every list/filter query in the app hits those columns.

</details>

---

## Card 16 — Prisma `include` vs `select`

**Q: What's the difference between `include` and `select` in a Prisma query?**

<details>
<summary>Reveal answer</summary>

- `include` = get the normal fields **plus** related data from another table (e.g., a booking + its service name + provider name, in one query).
- `select` = pick out **only** specific fields, dropping everything else.
- **Use case (yours):** `include` avoids firing a separate query per row when listing bookings (the N+1 problem). `select` is how you'd return only `name` + `email`, never `passwordHash`.

</details>

---

## Card 17 — React `key` prop

**Q: What's a `key` prop in a list, and why does React need it?**

<details>
<summary>Reveal answer</summary>

A `key` tells React **which item is which** when a list changes (items added, removed, reordered) — so it knows "this is the same item as before" instead of rebuilding everything from scratch.

**Use case (yours):** rendering bookings with `.map()` — each card gets `key={booking.id}`. If one booking is cancelled and removed, React only removes that one card.

</details>

---

## Card 18 — `FlatList` vs. `ScrollView`

**Q: Why use `FlatList` instead of `ScrollView` + `.map()` for a long list?**

<details>
<summary>Reveal answer</summary>

`ScrollView` + `.map()` renders **every item at once**, even ones off-screen — gets slow as the list grows. `FlatList` only renders what's **currently visible** (plus a small buffer) and reuses those components as you scroll — called "virtualization."

**Use case (yours):** booking history uses `FlatList` — even with hundreds of past bookings, only the visible ones render, so scrolling stays smooth.

</details>

---

## Card 19 — Server Component vs. Client Component (Next.js)

**Q: What's the difference between a Server Component and a Client Component?**

<details>
<summary>Reveal answer</summary>

- **Server Component** — runs only on the server, before it reaches the browser. Can talk directly to the database, use secrets — but **no `useState`, no `onClick`, no interactivity**.
- **Client Component** — marked `"use client"`, runs in the browser. Can do all the interactive stuff, but can't touch server-only secrets directly.
- **Use case (yours):** the admin panel is mostly forms/tables/buttons you click — that's Client Components. Something that just *displays* data with zero interaction (like a stat card) could stay a Server Component.

</details>

---

## Card 20 — `staleTime` (React Query)

**Q: What's `staleTime`, and why does it matter?**

<details>
<summary>Reveal answer</summary>

How long React Query treats cached data as "still fresh" before it'll bother refetching. While fresh, it just uses the cache — even on refocus. Once `staleTime` passes, it refetches on the next chance.

**Use case (yours):** services list barely changes → longer `staleTime` (less server load). Bookings change often → short/zero `staleTime`, so refetch-on-focus catches changes fast — which the mocked notification depends on.

</details>

---

## Card 21 — bcrypt vs. a fast hash (MD5/SHA-256)

**Q: Why bcrypt instead of a fast hash like MD5 or SHA-256 for passwords?**

<details>
<summary>Reveal answer</summary>

MD5/SHA-256 are designed to be **fast** — bad for passwords, because an attacker with stolen hashes can try billions of guesses per second. **bcrypt is deliberately slow** (tunable via "cost factor"), so cracking stays impractical even with stolen hashes. It also auto-adds a random **salt** per password, so identical passwords don't produce identical hashes.

**Use case (yours):** passwords hashed with bcrypt at cost factor 10 — even a stolen `User` table can't be brute-forced quickly.

</details>

---

## Card 22 — Monolith vs. microservices

**Q: Why is a monolith the right call here instead of microservices?**

<details>
<summary>Reveal answer</summary>

Microservices earn their place when you have **multiple teams needing independent deploys**, or genuinely different scaling needs per piece. This app has neither — one small system, modest scale, everything shares the same data. Splitting it adds **real cost**: network calls instead of function calls, and no single shared database transaction, for zero benefit here.

**Use case (yours):** booking creation checks the provider offers the service AND creates the booking — as a monolith, that's one atomic transaction. As microservices, you'd need to coordinate that across two services with no shared transaction.

</details>

---

## Card 23 — Single Responsibility Principle (SRP)

**Q: Give a concrete example of SRP from your own code.**

<details>
<summary>Reveal answer</summary>

SRP = **one reason to change** — not just "it does its own work" (too vague to count as an answer).

**Use case (yours):** `booking.controller.ts` only handles request/response — no business logic, that lives in `booking.service.ts`. If the *rule* for accepting a booking changes, only the service file changes. If the *response format* changes, only the controller changes. Two different reasons to change, two different files.

</details>

---

## Card 24 — The test pyramid

**Q: What's the "test pyramid," in one sentence?**

<details>
<summary>Reveal answer</summary>

A shape: **lots** of fast, cheap unit tests at the bottom, **fewer** integration tests in the middle, **very few** slow end-to-end tests at the top — because unit tests are cheap and e2e tests are expensive and slow.

**Use case (yours):** your backend is mostly thin logic wrapping DB calls, so there's not much pure logic to unit-test in isolation — you lean more on integration tests than the classic pyramid shape, which is a defensible choice, not a mistake.

</details>

---

## Card 25 — Where AI tools go wrong

**Q: What's one concrete thing AI tools are bad at, that you had to catch yourself?**

<details>
<summary>Reveal answer</summary>

They **hallucinate** — confidently make things up — and make **unwarranted assumptions**. They can also write more code than is actually needed (over-engineering). You have to check for consistency and catch these yourself, not trust the output blindly.

</details>
