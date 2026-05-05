import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <NavLink to="/dashboard" className="navbar-logo">MovieVerse</NavLink>
      <div className="navbar-links">
        <NavLink to="/dashboard" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Dashboard</NavLink>
        <NavLink to="/watchlist" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Watchlist</NavLink>
        <NavLink to="/liked" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Liked</NavLink>
        <NavLink to="/directors" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Top Directors</NavLink>
        <NavLink to="/recommendations" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Recommendations</NavLink>
        <button className="nav-btn-logout" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
}
