// Reusable presentational component — receives data and callbacks, never calls the API itself.
// Props: trackingId, destinationCity, serviceType, status, charge, weight, onCancel

const STATUS_COLORS = {
  booked: '#3b82f6',         // blue
  'in-transit': '#f97316',   // orange
  'out-for-delivery': '#a855f7', // purple
  delivered: '#22c55e',      // green
  cancelled: '#6b7280',      // grey
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  serviceType,
  status,
  charge,
  weight,
  onCancel,
  busy,
}) {
  const badgeColor = STATUS_COLORS[status] || '#6b7280';

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <span style={styles.trackingId}>{trackingId}</span>
        <span style={{ ...styles.badge, backgroundColor: badgeColor }}>
          {status}
        </span>
        {serviceType === 'express' && (
          <span style={styles.expressTag}>EXPRESS</span>
        )}
      </div>

      <div style={styles.details}>
        <div style={styles.row}>
          <span style={styles.label}>Destination</span>
          <span style={styles.value}>{destinationCity}</span>
        </div>
        <div style={styles.row}>
          <span style={styles.label}>Weight</span>
          <span style={styles.value}>{weight} kg</span>
        </div>
        <div style={styles.row}>
          <span style={styles.label}>Charge</span>
          <span style={styles.value}>₹{charge}</span>
        </div>
        <div style={styles.row}>
          <span style={styles.label}>Service</span>
          <span style={styles.value}>{serviceType}</span>
        </div>
      </div>

      {status === 'booked' && (
        <button
          style={busy ? { ...styles.cancelBtn, opacity: 0.6, cursor: 'default' } : styles.cancelBtn}
          onClick={() => onCancel && onCancel(trackingId)}
          disabled={busy}
        >
          {busy ? 'Cancelling…' : 'Cancel Parcel'}
        </button>
      )}
    </div>
  );
}

const styles = {
  card: {
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    padding: '16px',
    marginBottom: '16px',
    backgroundColor: '#fff',
    boxShadow: '0 1px 4px rgba(0,0,0,0.07)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '12px',
    flexWrap: 'wrap',
  },
  trackingId: {
    fontWeight: '700',
    fontSize: '14px',
    color: '#111827',
    fontFamily: 'monospace',
  },
  badge: {
    color: '#fff',
    padding: '2px 10px',
    borderRadius: '999px',
    fontSize: '12px',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  expressTag: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: '700',
    letterSpacing: '0.05em',
  },
  details: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '8px',
  },
  row: {
    display: 'flex',
    flexDirection: 'column',
  },
  label: {
    fontSize: '11px',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  value: {
    fontSize: '14px',
    color: '#111827',
    fontWeight: '500',
  },
  cancelBtn: {
    marginTop: '14px',
    backgroundColor: '#ef4444',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    padding: '8px 16px',
    cursor: 'pointer',
    fontWeight: '600',
    fontSize: '13px',
  },
};
