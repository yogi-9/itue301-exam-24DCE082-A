import { Router } from 'express';
import bcrypt from 'bcryptjs';
import Customer from '../models/Customer.js';
import { issueToken, requireAuth } from '../middleware/auth.js';

const router = Router();

/** public profile of a user — never includes the password hash */
function publicUser(u) {
  return { _id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role };
}

/**
 * POST /api/auth/register
 * Body: { name, email, password, phone, role? }
 * Password is hashed with bcrypt (10 rounds) before it ever touches Mongo.
 * Agent accounts can only be created here by passing role: 'agent'
 * (exam scope: no admin gate on signup; the seed script makes the real agent).
 */
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.body || {};

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: 'name, email, password and phone are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const exists = await Customer.findOne({ email: String(email).toLowerCase() });
    if (exists) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const hash = await bcrypt.hash(String(password), 10);
    // SECURITY: signup can NEVER mint an agent. Agents exist only via the
    // seed script (or a future admin panel) — otherwise anyone could
    // self-register and read every customer's parcels.
    const user = await Customer.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      password: hash,
      phone: String(phone).trim(),
      role: 'customer',
    });

    return res.status(201).json({
      message: 'Account created. Please sign in.',
      user: publicUser(user),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/login
 * Body: { email, password }
 * Returns { user, token } — JWT payload { userId, role }, 1h expiry.
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // named static — normalized email lookup, selects the hash for bcrypt
    const user = await Customer.findByEmail(email);
    // same error for unknown email and wrong password (no account enumeration)
    if (!user || !(await bcrypt.compare(String(password), user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    return res.json({ user: publicUser(user), token: issueToken(user) });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/auth/me — requires Bearer token; returns the current user.
 */
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await Customer.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json({ user: publicUser(user) });
  } catch (err) {
    return next(err);
  }
});

export default router;
