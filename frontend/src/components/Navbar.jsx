import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2 font-bold text-kinetic-700 text-lg">
          <span className="w-8 h-8 rounded-full bg-kinetic-500 text-white flex items-center justify-center">
            K
          </span>
          KineticAge
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link to="/services" className="text-gray-600 hover:text-kinetic-700">
            Services
          </Link>
          {user ? (
            <>
              <Link to="/dashboard" className="text-gray-600 hover:text-kinetic-700">
                My Bookings
              </Link>
              <span className="text-gray-400 hidden sm:inline">Hi, {user.name.split(' ')[0]}</span>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-md border border-gray-300 hover:bg-gray-50"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-gray-600 hover:text-kinetic-700">
                Log in
              </Link>
              <Link
                to="/register"
                className="px-3 py-1.5 rounded-md bg-kinetic-500 text-white hover:bg-kinetic-600"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
