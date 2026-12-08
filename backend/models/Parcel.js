import mongoose from 'mongoose';

/**
 * Business rules encoded at schema level (Task 4 groundwork, used by Task 3 routes):
 *  - status pipeline: booked -> in-transit -> out-for-delivery -> delivered | cancelled
 *  - weight bounds: 0.1 – 30 kg
 *  - serviceType: standard | express
 *  - charge is computed server-side only (customers can never post a price)
 */

export const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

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

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      default: generateTrackingId,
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
    },
    weight: {
      type: Number,
      required: [true, 'weight is required'],
      min: [0.1, 'weight must be at least 0.1 kg'],
      max: [30, 'weight cannot exceed 30 kg'],
    },
    serviceType: {
      type: String,
      enum: ['standard', 'express'],
      required: [true, 'serviceType is required'],
    },
    charge: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: [...STATUS_FLOW, 'cancelled'],
      default: 'booked',
      index: true,
    },
    statusHistory: [
      {
        status: String,
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// start the history with 'booked' on every new parcel
parcelSchema.pre('save', function (next) {
  if (this.isNew && this.statusHistory.length === 0) {
    this.statusHistory = [{ status: 'booked', at: new Date() }];
  }
  next();
});

export default mongoose.model('Parcel', parcelSchema);
