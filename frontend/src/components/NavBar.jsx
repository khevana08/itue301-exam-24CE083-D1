import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NavBar = () => {
  const { token, role, customer, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to={token ? '/my-parcels' : '/'} className="navbar-brand">
        📦 Swift<span>Parcel</span>
      </Link>
      <div className="navbar-links">
        {!token && (
          <Link to="/" className={`nav-link ${pathname === '/' ? 'active' : ''}`}>
            Login
          </Link>
        )}
        {token && (
          <>
            <Link to="/book" className={`nav-link ${pathname === '/book' ? 'active' : ''}`}>
              Book Parcel
            </Link>
            <Link to="/my-parcels" className={`nav-link ${pathname === '/my-parcels' ? 'active' : ''}`}>
              My Parcels
            </Link>
            {role === 'agent' && (
              <Link to="/agent" className={`nav-link ${pathname === '/agent' ? 'active' : ''}`}>
                Agent Panel
              </Link>
            )}
            <span className="user-chip">
              <span className="role-dot" />
              {customer?.name} · <strong>{role}</strong>
            </span>
            <button
              onClick={handleLogout}
              className="btn btn-secondary"
              style={{ padding: '0.4rem 0.85rem', marginLeft: '0.25rem' }}
            >
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
};

export default NavBar;
