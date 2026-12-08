import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useApiFetch from '../hooks/useApiFetch';
import { fetchHubs, bookParcel } from '../api/services';
import { BoxIcon, ArrowRight } from '../components/icons';

// Charge rule from the exam PDF:
//   standard: 50 + 20 * weight  (rounded)
//   express:  (50 + 20 * weight) * 1.5  (rounded)
// Returns null for any weight the backend would reject (0.1–30 kg),
// so the estimate can never show a price the server would refuse.
function computeCharge(weight, serviceType) {
  const w = parseFloat(weight);
  if (!Number.isFinite(w) || w < 0.1 || w > 30) return null;
  const base = 50 + 20 * w;
  return Math.round(serviceType === 'express' ? base * 1.5 : base);
}

export default function BookParcelPage() {
  const navigate = useNavigate();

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
    <main className="page">
      <div className="container">
        <div className="page-head">
          <div>
            <h1>Book a parcel</h1>
            <p>The price below is exactly what you'll pay — computed live as you fill the form.</p>
          </div>
        </div>

        <div className="panel panel-narrow">
          <div className="panel-head">
            <span className="ico"><BoxIcon /></span>
            <div>
              <h2>Parcel details</h2>
              <p>Weight up to 30 kg · destination anywhere in India</p>
            </div>
          </div>

          {formError && <div className="form-error" role="alert">{formError}</div>}
          {success && (
            <div className="form-success" role="status">
              <strong>Booked!</strong> Tracking ID: <strong>{success}</strong>
              <button className="link-arrow" onClick={() => navigate('/my-parcels')} style={{ marginLeft: 8, background: 'none', border: 'none' }}>
                View My Parcels <ArrowRight />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="originHubId">Origin hub</label>
              {loading ? (
                <div className="skeleton" style={{ padding: 12 }} data-testid="hub-loading">
                  <div className="sk-line" />
                </div>
              ) : error ? (
                <div className="form-error">
                  <span style={{ display: 'block', marginBottom: 8 }}>{error}</span>
                  <button type="button" className="retry-btn" onClick={refetch}>Retry</button>
                </div>
              ) : (
                <select
                  id="originHubId"
                  name="originHubId"
                  className="control"
                  value={form.originHubId}
                  onChange={handleChange}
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
            </div>

            <div className="field">
              <label htmlFor="destinationCity">Destination city</label>
              <input
                id="destinationCity"
                className="control"
                type="text"
                name="destinationCity"
                value={form.destinationCity}
                onChange={handleChange}
                required
                placeholder="e.g. Mumbai"
              />
            </div>

            <div className="field">
              <label htmlFor="weight">Weight (kg)</label>
              <input
                id="weight"
                className="control"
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
            </div>

            <div className="field">
              <label htmlFor="serviceType">Service type</label>
              <select
                id="serviceType"
                name="serviceType"
                className="control"
                value={form.serviceType}
                onChange={handleChange}
                required
              >
                <option value="standard">Standard · 50 + 20 × weight</option>
                <option value="express">Express · (50 + 20 × weight) × 1.5</option>
              </select>
            </div>

            <div className="charge-preview" aria-live="polite">
              <span>Estimated charge</span>
              <b>
                {estimatedCharge !== null
                  ? `₹${estimatedCharge}`
                  : parseFloat(form.weight) > 30
                    ? 'Max 30 kg'
                    : '—'}
              </b>
            </div>

            <div style={{ marginTop: 18 }}>
              <button className="btn btn-primary btn-block" type="submit" disabled={submitting || loading || !!error}>
                {submitting ? 'Booking…' : 'Book parcel'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
