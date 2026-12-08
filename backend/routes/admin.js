import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { cacheStats, cacheResetStats } from '../cache/memoryCache.js';
import { recentEvents } from '../events/eventLog.js';

const router = Router();

/**
 * GET /api/cache-stats — agent-only. Cache hit rate + live keys.
 * The evidence endpoint for the Task 5 report table.
 */
router.get('/cache-stats', requireAuth, requireRole('agent'), (req, res) => {
  res.json(cacheStats());
});

/**
 * POST /api/cache-stats/reset — agent-only. Zeroes the counters so a
 * clean MISS/HIT measurement run can start from zero.
 */
router.post('/cache-stats/reset', requireAuth, requireRole('agent'), (req, res) => {
  cacheResetStats();
  res.json({ message: 'counters reset', stats: cacheStats() });
});

/**
 * GET /api/events — agent-only. Recent event-bus emissions,
 * newest first. Proves the event-driven layer works without
 * blocking any HTTP response.
 */
router.get('/events', requireAuth, requireRole('agent'), (req, res) => {
  res.json(recentEvents());
});

export default router;
