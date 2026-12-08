import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';

const STATUS_OPTIONS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    setLoading(true);
    setError('');
    fetch(`${import.meta.env.VITE_API_URL}/api/parcels/my`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (res.status === 401) {
          logout();
          navigate('/login');
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          setError(data.message || 'Failed to load parcels.');
          return;
        }
        setParcels(data);
      })
      .catch(() => setError('Unable to load your parcels. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  // Derived filter — no extra API call
  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((p) => p.status === statusFilter);

  async function handleCancel(trackingId) {
    const parcel = parcels.find((p) => p.trackingId === trackingId);
    if (!parcel) return;
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/api/parcels/${parcel._id}/cancel`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Cancel failed');
        return;
      }
      // Update that parcel in state — no full re-fetch
      setParcels((prev) =>
        prev.map((p) =>
          p.trackingId === trackingId ? { ...p, ...data } : p
        )
      );
    } catch {
      alert('Network error while cancelling.');
    }
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.inner}>
        <div style={styles.headerRow}>
          <h2 style={styles.title}>📋 My Parcels</h2>
          <select
            style={styles.filter}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All Statuses' : s}
              </option>
            ))}
          </select>
        </div>

        {loading && <p style={styles.info}>Loading your parcels…</p>}

        {!loading && error && (
          <div style={styles.error}>{error}</div>
        )}

        {!loading && !error && filteredParcels.length === 0 && (
          <p style={styles.info}>No parcels found.</p>
        )}

        {!loading &&
          !error &&
          filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              weight={parcel.weight}
              onCancel={handleCancel}
            />
          ))}
      </div>
    </div>
  );
}

const styles = {
  wrapper: { minHeight: '100vh', backgroundColor: '#f3f4f6', padding: '32px 16px' },
  inner: { maxWidth: '640px', margin: '0 auto' },
  headerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' },
  title: { margin: 0, fontSize: '20px', color: '#111827' },
  filter: { padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', backgroundColor: '#fff' },
  info: { color: '#6b7280', fontSize: '14px' },
  error: { backgroundColor: '#fef2f2', color: '#dc2626', padding: '12px', borderRadius: '8px', border: '1px solid #fecaca', fontSize: '14px' },
};
