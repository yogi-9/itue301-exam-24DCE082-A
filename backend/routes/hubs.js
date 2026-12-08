import { Router } from 'express';
import Hub from '../models/Hub.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { cacheGet, cacheSet, cacheInvalidate } from '../cache/memoryCache.js';

const router = Router();
const CACHE_KEY = 'hubs:all';

/**
 * GET /api/hubs — public, cached for 60s (Task 5 cache).
 * Response headers (measurement evidence):
 *   X-Cache:        HIT | MISS
 *   X-Cache-TTL-ms: milliseconds the cached copy has left (HIT only)
 */
router.get('/', async (req, res, next) => {
  try {
    const { hit, value, msRemaining } = cacheGet(CACHE_KEY);
    res.set('X-Cache', hit ? 'HIT' : 'MISS');
    if (hit) res.set('X-Cache-TTL-ms', String(msRemaining));

    if (hit) {
      return res.json(value);
    }

    const hubs = await Hub.find({}).lean();
    cacheSet(CACHE_KEY, hubs); // default TTL 60s
    return res.json(hubs);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/hubs/:id — single hub, no cache (rarely used).
 */
router.get('/:id', async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id).lean();
    if (!hub) return res.status(404).json({ message: 'Hub not found' });
    return res.json(hub);
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/hubs/:id — agent-only. Toggles operational status and
 * INVALIDATES the hub cache, so the next GET reflects the change.
 * Body: { isOperational: boolean }
 */
router.patch('/:id', requireAuth, requireRole('agent'), async (req, res, next) => {
  try {
    const { isOperational } = req.body || {};
    if (typeof isOperational !== 'boolean') {
      return res.status(400).json({ message: 'isOperational must be true or false' });
    }
    const hub = await Hub.findByIdAndUpdate(
      req.params.id,
      { isOperational },
      { new: true, runValidators: true }
    ).lean();
    if (!hub) return res.status(404).json({ message: 'Hub not found' });

    const invalidated = cacheInvalidate(CACHE_KEY);
    console.log(`[cache] hubs:all invalidated -> ${invalidated}`);
    return res.json(hub);
  } catch (err) {
    return next(err);
  }
});

export default router;
