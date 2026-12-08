/**
 * 404 + central error handler — the end of every failed pipeline.
 * Never leaks stack traces in production.
 */
export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  // Mongoose validation / cast errors -> 400
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    const details = err.name === 'ValidationError'
      ? Object.values(err.errors).map((e) => e.message)
      : ['Invalid id format'];
    return res.status(400).json({ message: 'Validation failed', errors: details });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ message: `Duplicate ${field}: already in use` });
  }

  console.error('[error]', err);
  return res.status(err.status || 500).json({
    message: err.expose ? err.message : 'Internal server error',
  });
}
