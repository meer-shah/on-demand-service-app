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
