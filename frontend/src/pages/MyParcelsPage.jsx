import { useEffect, useState } from 'react';
import ParcelCard from '../components/ParcelCard';
import SkeletonList from '../components/SkeletonList';
import useApiFetch from '../hooks/useApiFetch';
import { fetchMyParcels, cancelParcel } from '../api/services';
import { printRequestTimings } from '../api/perf';
import { ListIcon, ArrowRight } from '../components/icons';
import { useNavigate } from 'react-router-dom';

const STATUS_OPTIONS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const navigate = useNavigate();
  // fetcher is stable; refetch() re-runs it (retry button + after cancel)
  const { data, loading, error, refetch } = useApiFetch(fetchMyParcels);
  const [statusFilter, setStatusFilter] = useState('All');
  const [cancelling, setCancelling] = useState(null); // parcel _id being cancelled
  const [cancelError, setCancelError] = useState('');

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
    setCancelError('');
    try {
      await cancelParcel(parcel._id);
      refetch(); // re-fetch the fresh list from the server
    } catch (err) {
      setCancelError(err.message);
    } finally {
      setCancelling(null);
    }
  }

  return (
    <main className="page">
      <div className="container-narrow">
        <div className="page-head">
          <div>
            <h1>My parcels</h1>
            <p>{parcels.length} shipment{parcels.length === 1 ? '' : 's'} · live status at every hub</p>
          </div>
        </div>

        <div className="filter-pills" style={{ marginBottom: 20 }}>
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s}
              className={`pill ${statusFilter === s ? 'active' : ''}`}
              onClick={() => setStatusFilter(s)}
            >
              {s}
            </button>
          ))}
        </div>

        {cancelError && (
          <div className="form-error" role="alert" style={{ marginTop: 0, marginBottom: 16 }}>
            {cancelError}
          </div>
        )}

        {loading && <SkeletonList count={3} />}

        {!loading && error && (
          <div className="state-empty">
            <div className="big">We couldn't load your parcels</div>
            <div className="small" style={{ marginBottom: 14 }}>{error}</div>
            <button className="retry-btn" onClick={refetch}>Try again</button>
          </div>
        )}

        {!loading && !error && filteredParcels.length === 0 && (
          <div className="state-empty">
            <div className="big"><ListIcon size={22} style={{ display: 'inline', verticalAlign: '-5px' }} /> Nothing here yet</div>
            <div className="small">
              {statusFilter !== 'All'
                ? `No parcels with status "${statusFilter}".`
                : 'Your booked parcels will appear here.'}
            </div>
            <button
              className="btn btn-primary btn-sm"
              style={{ marginTop: 18 }}
              onClick={() => navigate('/book')}
            >
              Book your first parcel <ArrowRight />
            </button>
          </div>
        )}

        {!loading && !error && filteredParcels.length > 0 && (
          <div className="parcel-list">
            {filteredParcels.map((parcel) => (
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
        )}
      </div>
    </main>
  );
}
