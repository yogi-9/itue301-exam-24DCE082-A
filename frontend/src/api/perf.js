/**
 * Task 2 helper — collect and print measured request latency.
 * Used by MyParcelsPage: every load of GET /api/parcels/my is timed,
 * and the table is printed to the browser console (console.table),
 * which the REPORT-SET-A.pdf screenshots will capture.
 */
import { getTimings, clearTimings } from './client';

export function printRequestTimings() {
  const rows = getTimings()
    .filter((t) => t.url?.includes('/api/parcels/my'))
    .map((t, i) => ({
      '#': i + 1,
      method: t.method.toUpperCase(),
      endpoint: t.url,
      status: t.status,
      'time (ms)': Number(t.ms.toFixed(1)),
    }));
  if (rows.length === 0) return null;
  // eslint-disable-next-line no-console
  console.table(rows, ['#', 'method', 'endpoint', 'status', 'time (ms)']);
  return rows;
}

export { clearTimings };
