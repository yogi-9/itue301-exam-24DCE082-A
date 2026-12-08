import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

// Charge rule from PDF:
//   standard: 50 + 20 * weight  (rounded to nearest rupee)
//   express:  (50 + 20 * weight) * 1.5  (rounded to nearest rupee)
function computeCharge(weight, serviceType) {
  const w = parseFloat(weight);
  if (!w || w <= 0) return null;
  const base = 50 + 20 * w;
  const amount = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(amount);
}

export default function BookParcelPage() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [form, setForm] = useState({
    originHubId: '',
    destinationCity: '',
    weight: '',
    serviceType: 'standard',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  // Derived — not stored in state
  const estimatedCharge = computeCharge(form.weight, form.serviceType);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/hubs`)
      .then((r) => r.json())
      .then((data) => setHubs(Array.isArray(data) ? data : []))
      .catch(() => setHubs([]));
  }, []);

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess(null);
    setLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId: form.originHubId,
          destinationCity: form.destinationCity,
          weight: parseFloat(form.weight),
          serviceType: form.serviceType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Booking failed');
        return;
      }
      setSuccess(data.trackingId);
      setForm({ originHubId: '', destinationCity: '', weight: '', serviceType: 'standard' });
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        <h2 style={styles.title}>📦 Book a Parcel</h2>

        {error && <div style={styles.error}>{error}</div>}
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

          {/* Derived value — computed during render, not stored in state */}
          <div style={styles.chargeBox}>
            Estimated charge:{' '}
            <strong>
              {estimatedCharge !== null ? `₹${estimatedCharge}` : '—'}
            </strong>
          </div>

          <button style={styles.btn} type="submit" disabled={loading}>
            {loading ? 'Booking…' : 'Book Parcel'}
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
  input: { padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', outline: 'none' },
  btn: { marginTop: '16px', padding: '11px', backgroundColor: '#1e40af', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: '600', fontSize: '15px', cursor: 'pointer' },
  error: { backgroundColor: '#fef2f2', color: '#dc2626', padding: '10px 12px', borderRadius: '6px', fontSize: '13px', marginBottom: '12px', border: '1px solid #fecaca' },
  success: { backgroundColor: '#f0fdf4', color: '#15803d', padding: '10px 12px', borderRadius: '6px', fontSize: '13px', marginBottom: '12px', border: '1px solid #bbf7d0', display: 'flex', flexDirection: 'column', gap: '6px' },
  chargeBox: { backgroundColor: '#eff6ff', color: '#1e40af', padding: '12px', borderRadius: '8px', fontSize: '15px', marginTop: '12px', textAlign: 'center' },
  linkBtn: { background: 'none', border: 'none', color: '#15803d', cursor: 'pointer', fontWeight: '600', fontSize: '13px', textDecoration: 'underline', textAlign: 'left' },
};
