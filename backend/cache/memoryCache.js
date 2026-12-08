/**
 * Tiny in-memory TTL cache — good enough for one Node process (exam scope).
 * GET /api/hubs uses it with a 60s TTL; PATCH hub invalidates the key.
 */
const store = new Map(); // key -> { value, expiresAt }

export const DEFAULT_TTL_MS = 60_000; // 60 seconds (per exam PDF)

export function cacheGet(key) {
  const entry = store.get(key);
  if (!entry) return { hit: false, value: undefined };
  if (Date.now() >= entry.expiresAt) {
    store.delete(key);
    return { hit: false, value: undefined };
  }
  return { hit: true, value: entry.value };
}

export function cacheSet(key, value, ttlMs = DEFAULT_TTL_MS) {
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function cacheInvalidate(key) {
  const had = store.delete(key);
  return had;
}

export function cacheStats() {
  const live = [...store.entries()].filter(([, e]) => Date.now() < e.expiresAt);
  return { keys: live.map(([k]) => k) };
}
