import mongoose from 'mongoose';

/**
 * ============================================================
 *  Parcel — the core domain model (Task 4)
 * ============================================================
 *  Schema design decisions:
 *   - customer / originHub are ObjectId refs (normalized; a customer can
 *     have many parcels, a hub serves many parcels).
 *   - charge is DENORMALIZED (copied onto the parcel) because it is frozen
 *     at booking time; it must never be recomputed or client-supplied.
 *   - statusHistory is an EMBEDDED subdocument array — it is always read
 *     together with the parcel and never queried on its own.
 *   - compound indexes match the real access patterns:
 *       { customer, createdAt }   -> GET /api/parcels/my (sorted, newest first)
 *       { status, createdAt }     -> GET /api/parcels/agent?status=...
 *       trackingId unique         -> tracking lookups
 */

export const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
export const ALL_STATUSES = [...STATUS_FLOW, 'cancelled'];

export function nextStatusOf(status) {
  const i = STATUS_FLOW.indexOf(status);
  return i >= 0 && i < STATUS_FLOW.length - 1 ? STATUS_FLOW[i + 1] : null;
}

/**
 * Charge formula from the exam PDF:
 *   standard: 50 + 20 * weight
 *   express:  (50 + 20 * weight) * 1.5
 * Both rounded to the nearest rupee.
 */
export function computeCharge(weight, serviceType) {
  const base = 50 + 20 * weight;
  const amount = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(amount);
}

/** trackingId format: SWF + base36 timestamp + 4 random digits */
export function generateTrackingId() {
  return `SWF${Date.now().toString(36).toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`;
}

const trackingIdRegex = /^SWF[A-Z0-9]{8,16}$/;

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, 'trackingId is required'],
      unique: true,
      index: true,
      default: generateTrackingId,
      validate: {
        validator: (v) => trackingIdRegex.test(v),
        message: (props) => `${props.value} is not a valid SWF tracking id`,
      },
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'customer is required'],
      index: true,
    },
    originHub: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: [true, 'originHub is required'],
    },
    destinationCity: {
      type: String,
      required: [true, 'destinationCity is required'],
      trim: true,
      minlength: [2, 'destinationCity must be at least 2 characters'],
      maxlength: [40, 'destinationCity must be at most 40 characters'],
    },
    weight: {
      type: Number,
      required: [true, 'weight is required'],
      min: [0.1, 'weight must be at least 0.1 kg'],
      max: [30, 'weight cannot exceed 30 kg'],
      validate: {
        validator: Number.isFinite,
        message: 'weight must be a finite number',
      },
    },
    serviceType: {
      type: String,
      enum: { values: ['standard', 'express'], message: 'serviceType must be standard or express' },
      required: [true, 'serviceType is required'],
    },
    charge: {
      type: Number,
      required: [true, 'charge is required'],
      min: [0, 'charge cannot be negative'],
      max: [100000, 'charge looks wrong (max ₹1,00,000)'],
      // Business rule AT THE SCHEMA LEVEL: the stored charge must equal the
      // formula's value for this weight + serviceType. A tampered or
      // client-supplied price is rejected by the database itself.
      validate: {
        validator: function (v) {
          return v === computeCharge(this.weight, this.serviceType);
        },
        message: () => 'charge does not match the pricing formula (50 + 20*weight, x1.5 for express)',
      },
    },
    status: {
      type: String,
      enum: { values: ALL_STATUSES, message: 'status must be a pipeline value' },
      default: 'booked',
      index: true,
    },
    statusHistory: {
      type: [
        {
          status: {
            type: String,
            enum: { values: ALL_STATUSES, message: 'history status must be a pipeline value' },
            required: true,
          },
          at: { type: Date, default: Date.now, required: true },
        },
      ],
      default: () => [],
    },
  },
  {
    timestamps: true, // createdAt + updatedAt, auto-managed
    strict: true,     // unknown fields are rejected, not silently stored
  }
);

/* ---------- indexes that match the app's real queries ---------- */
parcelSchema.index({ customer: 1, createdAt: -1 }); // "my parcels", newest first
parcelSchema.index({ status: 1, createdAt: -1 });   // agent panel status filter

/* ---------- virtuals (computed, never stored) ---------- */
parcelSchema.virtual('isTerminal').get(function () {
  return this.status === 'delivered' || this.status === 'cancelled';
});
parcelSchema.virtual('isCancellable').get(function () {
  return this.status === 'booked';
});

/* ---------- instance methods: business rules live WITH the model ---------- */
parcelSchema.methods.isOwnedBy = function (userId) {
  return String(this.customer) === String(userId);
};
parcelSchema.methods.nextStatus = function () {
  return nextStatusOf(this.status);
};
parcelSchema.methods.canAdvanceTo = function (candidate) {
  return nextStatusOf(this.status) === candidate;
};
parcelSchema.methods.canBeCancelledBy = function (userId) {
  return this.isOwnedBy(userId) && this.isCancellable;
};

/* ---------- statics: named queries ---------- */
parcelSchema.statics.findByTracking = function (trackingId) {
  return this.findOne({ trackingId });
};
parcelSchema.statics.findActiveForCustomer = function (customerId) {
  return this.find({ customer: customerId, status: { $nin: ['delivered', 'cancelled'] } })
    .sort({ createdAt: -1 });
};

/* ---------- hooks ---------- */
// start the history with 'booked' on every new parcel
parcelSchema.pre('save', function (next) {
  if (this.isNew && this.statusHistory.length === 0) {
    this.statusHistory = [{ status: 'booked', at: new Date() }];
  }
  next();
});

// JSON output should expose virtuals (isTerminal, isCancellable)
parcelSchema.set('toJSON', { virtuals: true });

export default mongoose.model('Parcel', parcelSchema);
