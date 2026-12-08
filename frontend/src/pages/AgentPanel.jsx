import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SkeletonList from '../components/SkeletonList';
import useApiFetch from '../hooks/useApiFetch';
import { fetchAgentParcels, updateParcelStatus } from '../api/services';

// This page is lazy-loaded via React.lazy + Suspense in App.jsx,
// so it ships as its own bundle chunk (separate network request).
// Status may only move forward along the pipeline.
const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
  delivered: null, // terminal
  cancelled: null, // terminal
};

export default function AgentPanel() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, refetch } = useApiFetch(fetchAgentParcels);
  const [updating, setUpdating] = useState(null); // parcel _id
  const [updateError, setUpdateError] = useState('');

  useEffect(() => {
    if (user && user.role !== 'agent') navigate('/', { replace: true });
  }, [user, navigate]);

  const parcels = Array.isArray(data) ? data : [];

  async function handleAdvance(parcel) {
    const next = NEXT_STATUS[parcel.status];
    if (!next) return;
    setUpdating(parcel._id);
    setUpdateError('');
    try {
      await updateParcelStatus(parcel._id, next);
      refetch();
    } catch (err) {
      setUpdateError(err.message);
    } finally {
      setUpdating(null);
    }
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.cardWide}>
        <h2 style={styles.title}>🛵 Agent Panel</h2>
        <p style={styles.sub}>
          Welcome, <strong>{user?.name || 'Agent'}</strong> — advance parcel status below.
        </p>

        {updateError && <div style={styles.error}>{updateError}</div>}

        {loading && <SkeletonList count={4} />}

        {!loading && error && (
          <div style={styles.errorRow}>
            <span>{error}</span>
            <button style={styles.retry} onClick={refetch}>Retry</button>
          </div>
        )}

        {!loading && !error && parcels.length === 0 && (
          <p style={styles.hint}>No parcels in the system yet.</p>
        )}

        {!loading && !error && parcels.map((p) => {
          const next = NEXT_STATUS[p.status];
          return (
            <div key={p._id} style={styles.row}>
              <div style={styles.rowLeft}>
                <span style={styles.trackingId}>{p.trackingId}</span>
                <span style={styles.meta}>
                  {p.destinationCity} · {p.weight} kg · {p.serviceType}
                </span>
              </div>
              <span style={{ ...styles.badge, backgroundColor: badgeColor(p.status) }}>
                {p.status}
              </span>
              {next ? (
                <button
                  style={styles.advanceBtn}
                  onClick={() => handleAdvance(p)}
                  disabled={updating === p._id}
                >
                  {updating === p._id ? '…' : `→ ${next}`}
                </button>
              ) : (
                <span style={styles.done}>final</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function badgeColor(status) {
  const map = {
    booked: '#3b82f6',
    'in-transit': '#f97316',
    'out-for-delivery': '#a855f7',
    delivered: '#22c55e',
    cancelled: '#6b7280',
  };
  return map[status] || '#6b7280';
}

const styles = {
  wrapper: { minHeight: '100vh', backgroundColor: '#f3f4f6', padding: '32px 16px' },
  cardWide: { maxWidth: '760px', margin: '0 auto', backgroundColor: '#fff', padding: '32px 28px', borderRadius: '12px', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' },
  title: { margin: '0 0 4px', fontSize: '22px', color: '#111827' },
  sub: { margin: '0 0 24px', color: '#6b7280', fontSize: '14px' },
  error: { backgroundColor: '#fef2f2', color: '#dc2626', padding: '10px 12px', borderRadius: '6px', fontSize: '13px', marginBottom: '16px', border: '1px solid #fecaca' },
  errorRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', color: '#dc2626', fontSize: '14px' },
  retry: { backgroundColor: '#dc2626', color: '#fff', border: 'none', borderRadius: '6px', padding: '6px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
  hint: { color: '#9ca3af', fontSize: '14px' },
  row: { display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 12px', borderBottom: '1px solid #f3f4f6', flexWrap: 'wrap' },
  rowLeft: { flex: '1', minWidth: '180px' },
  trackingId: { display: 'block', fontWeight: '700', fontSize: '13px', fontFamily: 'monospace', color: '#111827' },
  meta: { fontSize: '12px', color: '#6b7280' },
  badge: { color: '#fff', padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: '600', textTransform: 'capitalize' },
  advanceBtn: { backgroundColor: '#1e40af', color: '#fff', border: 'none', borderRadius: '6px', padding: '7px 14px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
  done: { color: '#9ca3af', fontSize: '12px', fontStyle: 'italic' },
};
