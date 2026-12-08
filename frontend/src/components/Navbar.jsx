import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { TruckIcon } from './icons';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header>
      {/* red utility bar, royalmail.com style */}
      <div className="utilbar">
        <div className="container">
          <span>🇮🇳 Delivering across 19,000+ pin codes</span>
          <span>
            <strong>24×7 support</strong> · 1800-000-0000
          </span>
        </div>
      </div>

      <nav className="nav">
        <div className="container nav-inner">
          <Link to="/" className="brand">
            <span className="brand-badge">
              <TruckIcon size={18} />
            </span>
            <span>
              Swift Parcel
              <small>Book · Track · Deliver</small>
            </span>
          </Link>

          <div className="nav-links">
            <NavLink to="/" end className="nav-link">Home</NavLink>
            {user && <NavLink to="/book" className="nav-link">Book</NavLink>}
            {user && <NavLink to="/my-parcels" className="nav-link">My Parcels</NavLink>}
            {user?.role === 'agent' && <NavLink to="/agent" className="nav-link">Agent Panel</NavLink>}
          </div>

          <div className="nav-user">
            {user ? (
              <>
                <span className="who">
                  <b>{user.name}</b>
                  {user.role}
                </span>
                <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Sign out</button>
              </>
            ) : (
              <>
                <Link className="btn btn-ghost btn-sm" to="/login">Sign in</Link>
                <Link className="btn btn-primary btn-sm" to="/register">Register</Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
