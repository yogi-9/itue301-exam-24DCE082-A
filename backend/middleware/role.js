/**
 * requireRole('agent') — role-based access control.
 * Must run after requireAuth (it reads req.user).
 */
export function requireRole(...allowed) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowed.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: this action requires role [${allowed.join(', ')}].`,
      });
    }
    return next();
  };
}
