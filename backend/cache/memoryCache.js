/**
 * ============================================================
 *  In-memory TTL cache (Task 5)
 * ============================================================
 *  Design:
 *   - Map<key, { value, expiresAt }> — O(1) get/set.
 *   - Lazy expiry: a stale entry is only deleted when read, so no
 *     background timer keeps the Node event-loop awake.
 *   - Counters (hits/misses) measure the hit rate — the evidence the
 *     report needs that caching actually removes DB load.
 *   - Scope: ONE process. Multi-instance deployments would move this
 *     to Redis (see README scaling analysis).
 */

const store = new Map(); // key -> { value, expiresAt }

export const DEFAULT_TTL_MS = 60_000; // 60 seconds (per exam PDF)

// measurement counters
const stats = { hits: 0, misses: 0, sets: 0, invalidations: 0 };

export function cacheGet(key) {
  const entry = store.get(key);
  if (!entry) {
    stats.misses += 1;
    return { hit: false, value: undefined, msRemaining: 0 };
  }
  if (Date.now() >= entry.expiresAt) {
    store.delete(key); // lazy expiry — no background sweeper needed
    stats.misses += 1;
    return { hit: false, value: undefined, msRemaining: 0 };
  }
  stats.hits += 1;
  return { hit: true, value: entry.value, msRemaining: entry.expiresAt - Date.now() };
}

export function cacheSet(key, value, ttlMs = DEFAULT_TTL_MS) {
  stats.sets += 1;
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function cacheInvalidate(key) {
  const had = store.delete(key);
  if (had) stats.invalidations += 1;
  return had;
}

/** live snapshot for the stats endpoint + report tables */
export function cacheStats() {
  const live = [...store.entries()].map(([key, e]) => ({
    key,
    msRemaining: Math.max(0, e.expiresAt - Date.now()),
  }));
  const total = stats.hits + stats.misses;
  return {
    ...stats,
    totalReads: total,
    hitRate: total === 0 ? null : Number(((stats.hits / total) * 100).toFixed(1)),
    keys: live,
  };
}

export function cacheResetStats() {
  stats.hits = 0;
  stats.misses = 0;
  stats.sets = 0;
  stats.invalidations = 0;
}
