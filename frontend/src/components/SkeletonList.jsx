/** Loading placeholder — shown while the API call is in flight (Task 2 UX). */
export default function SkeletonList({ count = 3 }) {
  return (
    <div data-testid="skeleton-list" aria-busy="true" aria-label="Loading parcels">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton" style={{ width: `${94 - i * 6}%` }}>
          <div className="sk-line" />
          <div className="sk-line" />
        </div>
      ))}
    </div>
  );
}
