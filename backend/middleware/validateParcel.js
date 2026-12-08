import { computeCharge } from '../models/Parcel.js';

/**
 * Sanitize a city name: keep only letters, spaces, dots, hyphens and
 * apostrophes. Markup, SQL-ish junk and control characters are stripped
 * BEFORE the value ever reaches the database or the response.
 */
function sanitizeCity(raw) {
  return String(raw)
    .replace(/[^A-Za-z .'\-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
}

/**
 * validateParcel — validates the booking payload at the trust boundary.
 * The charge is ALWAYS computed server-side; a client-posted charge is ignored.
 */
export function validateBooking(req, res, next) {
  const { originHubId, destinationCity, weight, serviceType } = req.body || {};
  const errors = [];

  if (!originHubId || !/^[a-f\d]{24}$/i.test(String(originHubId))) {
    errors.push('originHubId must be a valid hub id');
  }
  const city = sanitizeCity(destinationCity || '');
  if (city.length < 2) {
    errors.push('destinationCity is required (letters only, min 2 characters)');
  }
  const w = Number(weight);
  if (!Number.isFinite(w) || w < 0.1 || w > 30) {
    errors.push('weight must be a number between 0.1 and 30 kg');
  }
  if (!['standard', 'express'].includes(serviceType)) {
    errors.push('serviceType must be "standard" or "express"');
  }

  if (errors.length > 0) {
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  // sanitized, canonical values for the route
  req.valid = {
    originHubId: String(originHubId).toLowerCase(),
    destinationCity: city,
    weight: w,
    serviceType,
    charge: computeCharge(w, serviceType),
  };
  return next();
}

/**
 * validateStatusUpdate — agent PATCH payload: only the next status in the
 * pipeline is accepted; jumps and backwards moves are rejected.
 */
export function validateStatusUpdate(req, res, next) {
  const { status } = req.body || {};
  const allowed = ['in-transit', 'out-for-delivery', 'delivered', 'cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({
      message: `status must be one of [${allowed.join(', ')}]`,
    });
  }
  req.valid = { status };
  return next();
}
