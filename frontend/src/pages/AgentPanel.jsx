import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

// This page is lazy-loaded via React.lazy + Suspense in App.jsx
// It requires role === 'agent'; non-agents are redirected in ProtectedRoute

export default function AgentPanel() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && user.role !== 'agent') {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        <h2 style={styles.title}>🛵 Agent Panel</h2>
        <p style={styles.sub}>
          Welcome, <strong>{user?.name || 'Agent'}</strong>
        </p>
        <div style={styles.placeholder}>
          {/* Status update controls will be wired in Task 2 */}
          <p style={styles.hint}>Parcel status updates will appear here.</p>
        </div>
      </div>
    </div>
  );
}

const styles = {
  wrapper: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3f4f6' },
  card: { backgroundColor: '#fff', padding: '36px 32px', borderRadius: '12px', boxShadow: '0 4px 16px rgba(0,0,0,0.1)', width: '100%', maxWidth: '520px' },
  title: { margin: '0 0 8px', fontSize: '22px', color: '#111827' },
  sub: { margin: '0 0 24px', color: '#6b7280', fontSize: '14px' },
  placeholder: { border: '2px dashed #e5e7eb', borderRadius: '8px', padding: '32px', textAlign: 'center' },
  hint: { color: '#9ca3af', fontSize: '14px', margin: 0 },
};
