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
| 1 | GET /api/parcels/my | 200 | _fill after Task 3_ |
| 2 | GET /api/parcels/my | 200 | _fill after Task 3_ |
| 3 | GET /api/parcels/my | 200 | _fill after Task 3_ |

### Cache timing (GET `/api/hubs`) — Task 5

| # | Endpoint | Cache | Time (ms) |
|---|---|---|---|
| 1 | GET /api/hubs | MISS | _fill in Task 5_ |
| 2 | GET /api/hubs | HIT | _fill in Task 5_ |
| 3 | GET /api/hubs | MISS (after invalidation) | _fill in Task 5_ |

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
