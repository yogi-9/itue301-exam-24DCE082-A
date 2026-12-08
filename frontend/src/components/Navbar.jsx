import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.brand}>🚚 Swift Parcel</Link>
      <div style={styles.links}>
        {user ? (
          <>
            <Link to="/book" style={styles.link}>Book</Link>
            <Link to="/my-parcels" style={styles.link}>My Parcels</Link>
            {user.role === 'agent' && (
              <Link to="/agent" style={styles.link}>Agent Panel</Link>
            )}
            <span style={styles.name}>{user.name}</span>
            <button style={styles.logoutBtn} onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login" style={styles.link}>Login</Link>
            <Link to="/register" style={styles.link}>Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}

const styles = {
  nav: { backgroundColor: '#1e40af', padding: '0 24px', height: '56px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  brand: { color: '#fff', fontWeight: '700', fontSize: '18px', textDecoration: 'none' },
  links: { display: 'flex', alignItems: 'center', gap: '16px' },
  link: { color: '#bfdbfe', textDecoration: 'none', fontSize: '14px', fontWeight: '500' },
  name: { color: '#fff', fontSize: '13px' },
  logoutBtn: { background: 'none', border: '1px solid #93c5fd', color: '#bfdbfe', padding: '4px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' },
};
