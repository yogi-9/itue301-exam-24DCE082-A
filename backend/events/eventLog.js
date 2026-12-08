import { parcelBus } from './parcelEvents.js';

/**
 * Ring buffer of recent domain events (Task 5 evidence).
 * The HTTP response NEVER waits for a listener; the log records what the
 * bus emitted so the effect is observable via GET /api/events.
 */
const MAX = 50;
const log = [];

function record(type, payload) {
  log.push({ type, at: new Date().toISOString(), payload });
  if (log.length > MAX) log.shift();
}

export function recentEvents() {
  return [...log].reverse(); // newest first
}

/** attach the logger to every domain event the bus can emit */
export function registerEventLog() {
  parcelBus.on('parcel:booked', (p) => record('parcel:booked', p));
  parcelBus.on('parcel:status', (p) => record('parcel:status', p));
}
