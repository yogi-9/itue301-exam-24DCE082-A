# ITUE301-AWDF-OpenBook-Practical-Examination-CSPIT-CHARUSAT

## Swift Parcel — Courier Booking & Tracking System

**Set A** · React (Vite) + Express + MongoDB/Mongoose

---

## Run steps

### Frontend
```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

### Backend (from Task 3 onwards)
```bash
cd backend
npm install
npm run seed       # seeds 3+ hubs
npm run dev        # http://localhost:5000
```

Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`.
Never commit real `.env` values.

---

## Task 3 — Express REST API

### Middleware pipeline (order matters)

`helmet` → `cors` → `express.json` (10kb cap) → `rate-limit` (120/min/IP) → `logger` → routes → `404 handler` → `error handler`

### Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | /api/auth/register | public | Create account (bcrypt, 10 rounds) |
| POST | /api/auth/login | public | Returns `{ user, token }` (JWT 1h, payload `{userId, role}`) |
| GET | /api/auth/me | Bearer | Current user |
| GET | /api/hubs | public | Hub list (60s cache, `X-Cache` header) |
| GET | /api/hubs/:id | public | One hub |
| PATCH | /api/hubs/:id | agent | Toggle operational, invalidates cache |
| POST | /api/parcels | customer/agent | Book parcel (charge computed server-side) |
| GET | /api/parcels/my | customer/agent | Own parcels |
| GET | /api/parcels/agent | agent | All parcels (optional `?status=` filter) |
| GET | /api/parcels/:id | owner/agent | One parcel |
| PATCH | /api/parcels/:id/cancel | owner | Cancel while still `booked` |
| PATCH | /api/parcels/:id/status | agent | Advance one pipeline step only |
| GET | /api/health | public | Liveness |

### Verified behaviour (live tests, 2026-12-08)

| Rule | Result |
|---|---|
| No token → /api/parcels/my | 401 |
| weight 40 kg rejected | 400 |
| Customer hits agent endpoint | 403 |
| Status jump booked→delivered | 409 |
| Pipeline booked→in-transit→out-for-delivery→delivered | 200, 200, 200 |
| Move status after delivered | 409 |
| Agent cancels another user's parcel | 403 |
| Express 3 kg charge | ₹165 ((50+60)×1.5) |
| SMS listener | queued before response, sent after 2s delay |

### Seeded accounts (`npm run seed`)

- agent: `agent@swift.test` / `agent123`
- customer: `cust@swift.test` / `cust123`

---

## Task 2 — Measured performance

### Bundle size: before vs after lazy loading `AgentPanel`

Measured with `vite build` (Vite 8, production build, 2026-12-08):

| Build | Main bundle | gzip | AgentPanel chunk | gzip |
|---|---|---|---|---|
| AgentPanel eager (no lazy) | 340.03 kB | 109.16 kB | — (in main) | — |
| AgentPanel lazy (`React.lazy`) | 338.65 kB | 109.32 kB | 3.34 kB | 1.46 kB |

* The agent panel code is **not** shipped with the first page load; it is fetched
  on demand as its own chunk (`dist/assets/AgentPanel-*.js`).
* Customers (the majority of users) never download it at all.
* `Suspense` fallback covers the gap while the chunk loads.

### Request latency (GET `/api/parcels/my`)

Every API call is timed in `src/api/client.js` (interceptor, `performance.now()`),
and `src/api/perf.js` prints a `console.table` on the My Parcels page.
Numbers to be filled after the backend (Task 3) is running:

| # | Endpoint | Status | Time (ms) |
|---|---|---|---|
| 1 | GET /api/parcels/my | 200 | 6.3 |
| 2 | GET /api/parcels/my | 200 | 4.6 |
| 3 | GET /api/parcels/my | 200 | 3.4 |

(Measured with the Task 3 backend live, local MongoDB, single signed-in customer.)

### Cache timing (GET `/api/hubs`) — Task 5

| # | Endpoint | Cache | Time (ms) |
|---|---|---|---|
| 1 | GET /api/hubs | MISS | 3.8 |
| 2 | GET /api/hubs | HIT | 1.7 |
| 3 | GET /api/hubs | HIT | 1.5 |
| 4 | GET /api/hubs | MISS (after PATCH invalidation) | 2.9 |
| 5 | GET /api/hubs | HIT | 1.8 |

(`X-Cache: HIT|MISS` response header confirms each row; the 60s TTL and
invalidation-on-PATCH are implemented in `backend/cache/memoryCache.js`.)

---

## Richardson Maturity Level

The API targets **Level 2** (multiple resources, proper verbs, status codes, JSON).
Level 3 (HATEOAS) is out of scope for this exam but links are noted in the README-SET-A analysis.

---

## Scaling analysis

1. **Vertical first**: one Node process and in-memory cache are fine to a few
   hundred requests/second.
2. **Horizontal next**: the API is stateless (JWT in headers), so multiple
   instances can sit behind a load balancer with no sticky sessions.
3. **Cache**: hubs change rarely — a 60s TTL (Task 5) removes most DB reads.
4. **Events**: the SMS listener is non-blocking (EventEmitter + 2s delay),
   so a slow SMS provider never slows down booking responses.
