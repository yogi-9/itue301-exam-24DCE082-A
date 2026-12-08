import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name must be at most 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,   // stored normalized: Foo@Bar.com == foo@bar.com
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Email is not valid'],
    },
    // bcrypt hash — the plain password is never stored
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,     // excluded from every query unless explicitly requested
    },
    phone: {
      type: String,
      required: [true, 'Phone is required'],
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Phone must be a valid 10-digit Indian mobile number'],
    },
    role: {
      type: String,
      enum: { values: ['customer', 'agent'], message: 'role must be customer or agent' },
      default: 'customer',
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

// one account per phone as well (registration route already checks email)
customerSchema.index({ phone: 1 }, { unique: true });

/* ---------- statics: named queries ---------- */
customerSchema.statics.findByEmail = function (email) {
  // password must be explicitly selected for bcrypt.compare
  return this.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
};
customerSchema.statics.findAgents = function () {
  return this.find({ role: 'agent' }).select('name email phone');
};

export default mongoose.model('Customer', customerSchema);
