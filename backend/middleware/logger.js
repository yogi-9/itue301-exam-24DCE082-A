/**
 * Request logger — minimal structured line per request.
 * Runs first in the pipeline (before routes), so every request is traced,
 * including 404s and errors.
 */
export default function logger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms.toFixed(1)} ms)`
    );
  });
  next();
}
