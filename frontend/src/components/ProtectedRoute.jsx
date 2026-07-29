import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Guards routes/steps that require login (e.g. confirming a booking, dashboard).
// Redirects to /login and remembers where the user was headed so we can
// send them back after they authenticate.
export default function ProtectedRoute({ children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}
