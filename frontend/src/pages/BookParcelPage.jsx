import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useApiFetch from '../hooks/useApiFetch';
import { fetchHubs, bookParcel } from '../api/services';

// Charge rule from the PDF:
//   standard: 50 + 20 * weight  (rounded)
//   express:  (50 + 20 * weight) * 1.5  (rounded)
function computeCharge(weight, serviceType) {
  const w = parseFloat(weight);
  if (!w || w <= 0) return null;
  const base = 50 + 20 * w;
  return Math.round(serviceType === 'express' ? base * 1.5 : base);
}

export default function BookParcelPage() {
  const navigate = useNavigate();

  // hubs are fetched once via the shared hook — with loading + error + retry
  const { data: hubData, loading, error, refetch } = useApiFetch(fetchHubs);
  const hubs = Array.isArray(hubData) ? hubData : [];

  const [form, setForm] = useState({
    originHubId: '',
    destinationCity: '',
    weight: '',
    serviceType: 'standard',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState(null);

  // Derived value — computed during render, never stored in state
  const estimatedCharge = computeCharge(form.weight, form.serviceType);

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await bookParcel({
        originHubId: form.originHubId,
        destinationCity: form.destinationCity.trim(),
        weight: parseFloat(form.weight),
        serviceType: form.serviceType,
      });
      setSuccess(res.data.trackingId);
      setForm({ originHubId: '', destinationCity: '', weight: '', serviceType: 'standard' });
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        <h2 style={styles.title}>📦 Book a Parcel</h2>

        {formError && <div style={styles.error}>{formError}</div>}
        {success && (
          <div style={styles.success}>
            ✅ Booked! Tracking ID: <strong>{success}</strong>
            <button style={styles.linkBtn} onClick={() => navigate('/my-parcels')}>
              View My Parcels →
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>Origin Hub</label>
          {loading ? (
            <div style={styles.skeleton} data-testid="hub-loading" />
          ) : error ? (
            <div style={styles.hubError}>
              <span>{error}</span>
              <button type="button" style={styles.retry} onClick={refetch}>Retry</button>
            </div>
          ) : (
            <select
              name="originHubId"
              value={form.originHubId}
              onChange={handleChange}
              style={styles.input}
              required
            >
              <option value="">Select a hub…</option>
              {hubs.map((h) => (
                <option key={h._id} value={h._id} disabled={!h.isOperational}>
                  {h.name} — {h.city} {!h.isOperational ? '(Closed)' : ''}
                </option>
              ))}
            </select>
          )}

          <label style={styles.label}>Destination City</label>
          <input
            style={styles.input}
            type="text"
            name="destinationCity"
            value={form.destinationCity}
            onChange={handleChange}
            required
            placeholder="e.g. Mumbai"
          />

          <label style={styles.label}>Weight (kg)</label>
          <input
            style={styles.input}
            type="number"
            name="weight"
            value={form.weight}
            onChange={handleChange}
            required
            min="0.1"
            max="30"
            step="0.1"
            placeholder="e.g. 2.5"
          />

          <label style={styles.label}>Service Type</label>
          <select
            name="serviceType"
            value={form.serviceType}
            onChange={handleChange}
            style={styles.input}
            required
          >
            <option value="standard">Standard</option>
            <option value="express">Express</option>
          </select>

          <div style={styles.chargeBox}>
            Estimated charge:{' '}
            <strong>{estimatedCharge !== null ? `₹${estimatedCharge}` : '—'}</strong>
          </div>

          <button style={styles.btn} type="submit" disabled={submitting || loading || !!error}>
            {submitting ? 'Booking…' : 'Book Parcel'}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  wrapper: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3f4f6', padding: '24px' },
  card: { backgroundColor: '#fff', padding: '36px 32px', borderRadius: '12px', boxShadow: '0 4px 16px rgba(0,0,0,0.1)', width: '100%', maxWidth: '480px' },
  title: { margin: '0 0 24px', fontSize: '20px', color: '#111827' },
  form: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '13px', fontWeight: '600', color: '#374151', marginTop: '10px' },
  input: { padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', outline: 'none', backgroundColor: '#fff' },
  btn: { marginTop: '16px', padding: '11px', backgroundColor: '#1e40af', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: '600', fontSize: '15px', cursor: 'pointer' },
  error: { backgroundColor: '#fef2f2', color: '#dc2626', padding: '10px 12px', borderRadius: '6px', fontSize: '13px', marginBottom: '12px', border: '1px solid #fecaca' },
  success: { backgroundColor: '#f0fdf4', color: '#15803d', padding: '10px 12px', borderRadius: '6px', fontSize: '13px', marginBottom: '12px', border: '1px solid #bbf7d0', display: 'flex', flexDirection: 'column', gap: '6px' },
  chargeBox: { backgroundColor: '#eff6ff', color: '#1e40af', padding: '12px', borderRadius: '8px', fontSize: '15px', marginTop: '12px', textAlign: 'center' },
  linkBtn: { background: 'none', border: 'none', color: '#15803d', cursor: 'pointer', fontWeight: '600', fontSize: '13px', textDecoration: 'underline', textAlign: 'left' },
  skeleton: { height: '40px', borderRadius: '6px', backgroundColor: '#e5e7eb', animation: 'skeleton-pulse 1.2s ease-in-out infinite' },
  hubError: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', color: '#dc2626', fontSize: '13px' },
  retry: { backgroundColor: '#dc2626', color: '#fff', border: 'none', borderRadius: '6px', padding: '6px 14px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
};
