/** Loading placeholder — shown while the API call is in flight (Task 2 UX). */
export default function SkeletonList({ count = 3 }) {
  return (
    <div data-testid="skeleton-list">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={styles.card}>
          <div style={{ ...styles.line, width: '38%' }} />
          <div style={{ ...styles.line, width: '85%' }} />
          <div style={{ ...styles.line, width: '60%' }} />
        </div>
      ))}
    </div>
  );
}

const styles = {
  card: {
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    padding: '18px',
    marginBottom: '16px',
    backgroundColor: '#fff',
  },
  line: {
    height: '14px',
    borderRadius: '6px',
    backgroundColor: '#e5e7eb',
    marginBottom: '10px',
    animation: 'skeleton-pulse 1.2s ease-in-out infinite',
  },
};
