import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SkeletonList from '../components/SkeletonList';
import useApiFetch from '../hooks/useApiFetch';
import { fetchAgentParcels, updateParcelStatus } from '../api/services';
import { TruckIcon } from '../components/icons';

// This page is lazy-loaded via React.lazy + Suspense in App.jsx,
// so it ships as its own bundle chunk (separate network request).
// Status may only move forward along the pipeline.
const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
  delivered: null,
  cancelled: null,
};

const STATUS_CLASS = {
  booked: 'booked',
  'in-transit': 'in-transit',
  'out-for-delivery': 'out-for-delivery',
  delivered: 'delivered',
  cancelled: 'cancelled',
};

export default function AgentPanel() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, refetch } = useApiFetch(fetchAgentParcels);
  const [updating, setUpdating] = useState(null);
  const [updateError, setUpdateError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (user && user.role !== 'agent') navigate('/', { replace: true });
  }, [user, navigate]);

  const all = Array.isArray(data) ? data : [];
  const parcels = filter === 'all' ? all : all.filter((p) => p.status === filter);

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
    <main className="page">
      <div className="container">
        <div className="page-head">
          <div>
            <h1>Agent panel</h1>
            <p>Welcome, <strong>{user?.name}</strong> — advance parcel status through the pipeline below.</p>
          </div>
        </div>

        {updateError && <div className="form-error" role="alert" style={{ marginBottom: 16 }}>{updateError}</div>}

        <div className="filter-pills" style={{ marginBottom: 20 }}>
          {['all', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'].map((s) => (
            <button key={s} className={`pill ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
              {s}
            </button>
          ))}
        </div>

        <div className="panel" style={{ padding: 0 }}>
          {loading && <div style={{ padding: 24 }}><SkeletonList count={4} /></div>}

          {!loading && error && (
            <div className="state-empty">
              <div className="big">{error}</div>
              <button className="retry-btn" style={{ marginTop: 14 }} onClick={refetch}>Retry</button>
            </div>
          )}

          {!loading && !error && parcels.length === 0 && (
            <div className="state-empty">
              <div className="big">No parcels {filter !== 'all' ? `with status "${filter}"` : 'in the system'}.</div>
            </div>
          )}

          {!loading && !error && parcels.map((p) => {
            const next = NEXT_STATUS[p.status];
            return (
              <div key={p._id} className="agent-row">
                <div className="a-left">
                  <div className="a-id">{p.trackingId}</div>
                  <div className="a-meta">
                    {p.destinationCity} · {p.weight} kg · {p.serviceType}
                    {p.customer?.name && <> · {p.customer.name}</>}
                  </div>
                </div>
                <span className={`badge ${STATUS_CLASS[p.status]}`}>{p.status}</span>
                <div className="a-actions">
                  {next ? (
                    <button
                      className="btn btn-primary btn-sm btn-advance"
                      onClick={() => handleAdvance(p)}
                      disabled={updating === p._id}
                    >
                      <TruckIcon size={14} />
                      {updating === p._id ? 'Moving…' : `→ ${next}`}
                    </button>
                  ) : (
                    <span className="final-pill">final</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
