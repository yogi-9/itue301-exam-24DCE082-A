import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { trackParcel } from '../api/services';
import {
  TruckIcon, BoxIcon, BoltIcon, ShieldIcon, PinIcon,
  SearchIcon, ClockIcon, ArrowRight,
} from '../components/icons';

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const signedInDest = user ? '/my-parcels' : '/login';

  const [trackId, setTrackId] = useState('');
  const [trackResult, setTrackResult] = useState(null); // {status, destinationCity, serviceType, originHub}
  const [trackError, setTrackError] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);

  async function handleTrack(e) {
    e.preventDefault();
    const id = trackId.trim();
    if (!id) {
      setTrackError('Enter the tracking ID from your booking (it starts with SWF).');
      setTrackResult(null);
      return;
    }
    setTrackError('');
    setTrackResult(null);
    setTrackLoading(true);
    try {
      const res = await trackParcel(id);
      setTrackResult(res.data);
    } catch (err) {
      setTrackError(err.message);
    } finally {
      setTrackLoading(false);
    }
  }

  return (
    <main>
      {/* ---------------- hero ---------------- */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="hero-eyebrow">
              <BoltIcon size={13} /> Express delivery now available
            </span>
            <h1>
              Send anything, <em>anywhere</em> in India — with a tracking ID you can trust.
            </h1>
            <p className="lead">
              Book a parcel in under a minute, watch it move hub by hub,
              and get SMS updates at every step. Transparent pricing, no surprises.
            </p>

            {/* tracking bar — the signature royalmail.com element */}
            <div className="tracker-card">
              <h3>Track your parcel</h3>
              <p className="hint">Enter the tracking ID from your booking confirmation (e.g. SWF…)</p>
              <form className="tracker-input" onSubmit={handleTrack}>
                <input
                  value={trackId}
                  onChange={(e) => setTrackId(e.target.value)}
                  placeholder="e.g. SWFMTZ2K4C7812"
                  aria-label="Tracking ID"
                />
                <button className="btn btn-primary" type="submit" disabled={trackLoading}>
                  <SearchIcon size={16} /> {trackLoading ? 'Checking…' : 'Track'}
                </button>
              </form>

              {trackError && (
                <p className="form-error" style={{ marginTop: 12, marginBottom: 0 }} role="alert">
                  {trackError}
                </p>
              )}

              {trackResult && (
                <div className="form-success" style={{ marginTop: 12, marginBottom: 0 }} role="status">
                  <strong>{trackResult.trackingId}</strong> is{' '}
                  <strong style={{ textTransform: 'capitalize' }}>{trackResult.status}</strong> · heading to{' '}
                  <strong>{trackResult.destinationCity}</strong>
                  {trackResult.originHub?.name && <> via {trackResult.originHub.name}</>}
                  {trackResult.serviceType === 'express' && ' · EXPRESS'}
                </div>
              )}

              <p className="tracker-note">
                Sign in to see live status, history and delivery updates for all your parcels.
              </p>
            </div>

            <div className="hero-cta">
              <button className="btn btn-primary" onClick={() => navigate(user ? '/book' : '/register')}>
                <BoxIcon size={17} /> Book a parcel
              </button>
              <button className="btn btn-ghost" onClick={() => navigate(signedInDest)}>
                My shipments <ArrowRight />
              </button>
            </div>

            <div className="hero-stats">
              <div className="stat"><b>19k+</b><span>pin codes served</span></div>
              <div className="stat"><b>4.9/5</b><span>customer rating</span></div>
              <div className="stat"><b>24 hrs</b><span>express delivery</span></div>
            </div>
          </div>

          <div className="parcel-illus" aria-hidden="true">
            <div className="parcel-box">
              <div className="parcel-face front">
                <div className="parcel-tape" />
                <div className="parcel-label">SWIFT</div>
              </div>
            </div>
            <div className="parcel-shadow" />
          </div>
        </div>
      </section>

      {/* ---------------- services ---------------- */}
      <section className="section">
        <div className="container">
          <div className="page-head">
            <div>
              <h1>Our services</h1>
              <p>Two simple ways to send. One price you see before you pay.</p>
            </div>
          </div>
          <div className="cards-grid">
            <div className="card">
              <div className="card-icon"><TruckIcon /></div>
              <h3>Standard delivery</h3>
              <p>
                Reliable next-day-to-3-day delivery between any two operational hubs.
                Ideal for everyday parcels up to 30 kg.
              </p>
              <div className="price">from <span>₹70</span> · 50 + 20 × weight</div>
            </div>
            <div className="card">
              <div className="card-icon"><BoltIcon /></div>
              <h3>Express delivery</h3>
              <p>
                Priority handling through our express lane with the fastest hub-to-hub
                routing. Same booking, 1.5× the speed.
              </p>
              <div className="price">from <span>₹105</span> · (50 + 20 × weight) × 1.5</div>
            </div>
            <div className="card">
              <div className="card-icon"><ShieldIcon /></div>
              <h3>Safe &amp; tracked</h3>
              <p>
                Every parcel gets a unique tracking ID and a full status history:
                booked, in transit, out for delivery, delivered. Cancel any time before it moves.
              </p>
              <div className="price">included <span>free</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- dark band ---------------- */}
      <section className="band">
        <div className="container band-grid">
          <div className="b-item"><b>4 hubs</b><span>operational network</span></div>
          <div className="b-item"><b>2 services</b><span>standard &amp; express</span></div>
          <div className="b-item"><b>1 hour</b><span>secure session tokens</span></div>
          <div className="b-item"><b>60 s</b><span>live hub cache</span></div>
        </div>
      </section>

      {/* ---------------- how it works ---------------- */}
      <section className="section">
        <div className="container">
          <div className="page-head">
            <div>
              <h1>How it works</h1>
              <p>Three steps from your door to theirs.</p>
            </div>
          </div>
          <div className="cards-grid">
            <div className="card">
              <div className="card-icon"><PinIcon /></div>
              <h3>1 · Book</h3>
              <p>Pick an origin hub, destination city, weight and service type. The price updates as you type — computed live.</p>
            </div>
            <div className="card">
              <div className="card-icon"><ClockIcon /></div>
              <h3>2 · Track</h3>
              <p>Follow your parcel along the pipeline and get an SMS confirmation the moment it is booked.</p>
            </div>
            <div className="card">
              <div className="card-icon"><BoxIcon /></div>
              <h3>3 · Delivered</h3>
              <p>Agents advance your parcel at every hub. Watch it move from booked to delivered in real time.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
