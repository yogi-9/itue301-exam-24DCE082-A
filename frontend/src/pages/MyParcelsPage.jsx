import { useEffect, useState } from 'react';
import ParcelCard from '../components/ParcelCard';
import SkeletonList from '../components/SkeletonList';
import useApiFetch from '../hooks/useApiFetch';
import { fetchMyParcels, cancelParcel } from '../api/services';
import { printRequestTimings } from '../api/perf';

const STATUS_OPTIONS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  // fetcher is stable; refetch() re-runs it (retry button + after cancel)
  const { data, loading, error, refetch } = useApiFetch(fetchMyParcels);
  const [statusFilter, setStatusFilter] = useState('All');
  const [cancelling, setCancelling] = useState(null); // parcel _id being cancelled

  const parcels = Array.isArray(data) ? data : [];

  // Print the measured latency table (screenshot evidence for Task 2)
  // in an effect, after the request has actually finished.
  useEffect(() => {
    if (!loading && !error) printRequestTimings();
  }, [loading, error]);

  const filteredParcels =
    statusFilter === 'All' ? parcels : parcels.filter((p) => p.status === statusFilter);

  async function handleCancel(trackingId) {
    const parcel = parcels.find((p) => p.trackingId === trackingId);
    if (!parcel) return;
    setCancelling(parcel._id);
    try {
      await cancelParcel(parcel._id);
      refetch(); // re-fetch the fresh list from the server
    } catch {
      window.alert('Could not cancel this parcel.');
    } finally {
      setCancelling(null);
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

        {loading && <SkeletonList count={3} />}

        {!loading && error && (
          <div style={styles.errorBox}>
            <p style={styles.errorText}>{error}</p>
            <button style={styles.retryBtn} onClick={refetch}>Retry</button>
          </div>
        )}

        {!loading && !error && filteredParcels.length === 0 && (
          <p style={styles.info}>No parcels found. Book your first one!</p>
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
              busy={cancelling === parcel._id}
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
  errorBox: { backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '16px', textAlign: 'center' },
  errorText: { color: '#dc2626', fontSize: '14px', margin: '0 0 12px' },
  retryBtn: { backgroundColor: '#1e40af', color: '#fff', border: 'none', borderRadius: '6px', padding: '8px 20px', fontWeight: '600', cursor: 'pointer', fontSize: '13px' },
};
