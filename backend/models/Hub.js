import mongoose from 'mongoose';

const hubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Hub name is required'],
      trim: true,
      minlength: [2, 'Hub name must be at least 2 characters'],
      maxlength: [60, 'Hub name must be at most 60 characters'],
    },
    city: {
      type: String,
      required: [true, 'Hub city is required'],
      trim: true,
      minlength: [2, 'Hub city must be at least 2 characters'],
      maxlength: [40, 'Hub city must be at most 40 characters'],
    },
    isOperational: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

// no duplicate hub for the same name+city
hubSchema.index({ name: 1, city: 1 }, { unique: true });
hubSchema.index({ city: 1 });

/* ---------- statics: named queries ---------- */
hubSchema.statics.findOperational = function () {
  return this.find({ isOperational: true }).sort({ city: 1 });
};

export default mongoose.model('Hub', hubSchema);
