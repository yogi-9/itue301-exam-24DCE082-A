import jwt from 'jsonwebtoken';

/**
 * requireAuth — verifies the Bearer token and attaches req.user.
 * JWT payload (per exam PDF): { userId, role }, 1 hour expiry, signed server-side.
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'No token provided. Please sign in.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // payload carries userId + role (never trust a client-sent role)
    req.user = { id: payload.userId, role: payload.role };
    return next();
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    return res.status(401).json({
      message: expired ? 'Session expired. Please sign in again.' : 'Invalid token.',
    });
  }
}

/** issueToken — creates the 1-hour JWT */
export function issueToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
}
