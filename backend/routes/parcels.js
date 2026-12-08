import { Router } from 'express';
import Parcel from '../models/Parcel.js';
import Hub from '../models/Hub.js';
import Customer from '../models/Customer.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { validateBooking, validateStatusUpdate } from '../middleware/validateParcel.js';
import { parcelBus } from '../events/parcelEvents.js';

const router = Router();

/** the fields every parcel response carries */
const POPULATE = [
  { path: 'originHub', select: 'name city isOperational' },
];

async function ownerPhone(customerId) {
  const c = await Customer.findById(customerId).select('phone name');
  return c || { phone: 'unknown', name: 'unknown' };
}

/**
 * POST /api/parcels — book a parcel (customer, auth required).
 * Charge is ALWAYS computed server-side (req.valid.charge).
 * Emits `parcel:booked` after the save; the SMS listener reacts async.
 */
router.post('/', requireAuth, requireRole('customer', 'agent'), validateBooking, async (req, res, next) => {
  try {
    // origin hub must exist and be operational
    const hub = await Hub.findById(req.valid.originHubId);
    if (!hub) return res.status(404).json({ message: 'Origin hub not found' });
    if (!hub.isOperational) {
      return res.status(409).json({ message: `Hub ${hub.name} is currently non-operational` });
    }

    // the booking customer must actually exist (a token can outlive a
    // re-seeded database — never save a parcel with a dangling ref)
    const owner = await Customer.findById(req.user.id).select('name phone');
    if (!owner) {
      return res.status(401).json({ message: 'Your account no longer exists. Please sign in again.' });
    }

    const parcel = await Parcel.create({
      customer: req.user.id,
      originHub: hub._id,
      destinationCity: req.valid.destinationCity,
      weight: req.valid.weight,
      serviceType: req.valid.serviceType,
      charge: req.valid.charge, // server-computed, never client-supplied
    });

    // Event-driven side effect — booking response does NOT wait for SMS
    parcelBus.emit('parcel:booked', {
      trackingId: parcel.trackingId,
      customerPhone: owner.phone,
      customerName: owner.name,
      destinationCity: parcel.destinationCity,
      charge: parcel.charge,
    });

    const populated = await Parcel.findById(parcel._id).populate(POPULATE);
    return res.status(201).json(populated);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/parcels/my — the signed-in customer's own parcels only.
 */
router.get('/my', requireAuth, requireRole('customer', 'agent'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customer: req.user.id })
      .populate(POPULATE)
      .sort({ createdAt: -1 })
      .lean();
    return res.json(parcels);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/parcels/agent — agent-only: every parcel in the system.
 */
router.get('/agent', requireAuth, requireRole('agent'), async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const parcels = await Parcel.find(filter)
      .populate(POPULATE)
      .populate({ path: 'customer', select: 'name phone' })
      .sort({ createdAt: -1 })
      .lean();
    return res.json(parcels);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/parcels/track/:trackingId — PUBLIC. Anyone with a tracking ID
 * can see its pipeline status. No customer data, no charge, no ids leaked.
 */
router.get('/track/:trackingId', async (req, res, next) => {
  try {
    const parcel = await Parcel.findOne({ trackingId: req.params.trackingId })
      .select('trackingId destinationCity serviceType status statusHistory updatedAt originHub')
      .populate('originHub', 'name city')
      .lean();
    if (!parcel) return res.status(404).json({ message: 'No parcel found with that tracking ID' });
    return res.json(parcel);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/parcels/:id — owner or agent can read one parcel.
 */
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id).populate(POPULATE).lean();
    if (!parcel) return res.status(404).json({ message: 'Parcel not found' });

    const isOwner = String(parcel.customer) === String(req.user.id);
    if (!isOwner && req.user.role !== 'agent') {
      return res.status(403).json({ message: 'You can only view your own parcels' });
    }
    return res.json(parcel);
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/parcels/:id/cancel — owner cancels a parcel that is still
 * 'booked'. Once in transit it cannot be cancelled (business rule).
 */
router.patch('/:id/cancel', requireAuth, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ message: 'Parcel not found' });

    // business rule lives on the model itself
    if (!parcel.canBeCancelledBy(req.user.id)) {
      if (!parcel.isOwnedBy(req.user.id)) {
        return res.status(403).json({ message: 'You can only cancel your own parcels' });
      }
      return res.status(409).json({
        message: `Cannot cancel a parcel that is already '${parcel.status}'`,
      });
    }

    parcel.status = 'cancelled';
    parcel.statusHistory.push({ status: 'cancelled', at: new Date() });
    await parcel.save();

    const { phone } = await ownerPhone(parcel.customer);
    parcelBus.emit('parcel:status', { trackingId: parcel.trackingId, status: 'cancelled', customerPhone: phone });

    const populated = await Parcel.findById(parcel._id).populate(POPULATE);
    return res.json(populated);
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/parcels/:id/status — agent-only. Status may only advance
 * one step along the pipeline (booked -> in-transit -> out-for-delivery -> delivered).
 */
router.patch('/:id/status', requireAuth, requireRole('agent'), validateStatusUpdate, async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ message: 'Parcel not found' });

    // only the NEXT status in the pipeline is accepted (no jumps, no going back)
    if (req.valid.status === 'cancelled') {
      return res.status(400).json({ message: 'Agents cancel via a separate workflow; this endpoint only advances the pipeline' });
    }
    if (parcel.isTerminal) {
      return res.status(409).json({ message: `Parcel is already terminal ('${parcel.status}')` });
    }
    if (!parcel.canAdvanceTo(req.valid.status)) {
      return res.status(409).json({
        message: `Invalid transition: '${parcel.status}' can only move to '${parcel.nextStatus()}'`,
      });
    }

    parcel.status = req.valid.status;
    parcel.statusHistory.push({ status: req.valid.status, at: new Date() });
    await parcel.save();

    const { phone } = await ownerPhone(parcel.customer);
    parcelBus.emit('parcel:status', { trackingId: parcel.trackingId, status: req.valid.status, customerPhone: phone });

    const populated = await Parcel.findById(parcel._id).populate(POPULATE);
    return res.json(populated);
  } catch (err) {
    return next(err);
  }
});

export default router;
