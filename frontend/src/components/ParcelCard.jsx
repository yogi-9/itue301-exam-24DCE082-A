// Reusable presentational component — receives data and callbacks, never calls the API itself.
// Status rail: booked -> in-transit -> out-for-delivery -> delivered (cancelled shows a pill).

const RAIL = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function railState(status) {
  if (status === 'cancelled') return null;
  const idx = RAIL.indexOf(status);
  return idx; // -1 unknown
}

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
  const idx = railState(status);

  return (
    <article className="parcel-card">
      <div className="pc-top">
        <span className="pc-id">{trackingId}</span>
        <span className={`badge ${status}`}>{status}</span>
        {serviceType === 'express' && <span className="tag-express">EXPRESS</span>}
      </div>

      {idx !== null && (
        <div className="rail" aria-label={`Status: ${status}`}>
          {RAIL.map((step, i) => (
            <div
              key={step}
              className={`step ${i < idx ? 'done' : ''} ${i === idx ? 'now' : ''}`}
            >
              {step}
            </div>
          ))}
        </div>
      )}

      <div className="pc-details">
        <div className="d"><span>Destination</span><b>{destinationCity}</b></div>
        <div className="d"><span>Weight</span><b>{weight} kg</b></div>
        <div className="d"><span>Charge</span><b>₹{charge}</b></div>
        <div className="d"><span>Service</span><b style={{ textTransform: 'capitalize' }}>{serviceType}</b></div>
      </div>

      {status === 'booked' && (
        <button
          className="btn btn-ghost btn-sm"
          style={{ marginTop: 16, color: '#c3002a', borderColor: '#e9b6bf' }}
          onClick={() => onCancel && onCancel(trackingId)}
          disabled={busy}
        >
          {busy ? 'Cancelling…' : 'Cancel parcel'}
        </button>
      )}
    </article>
  );
}
