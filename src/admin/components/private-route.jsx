import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/auth.js';
import Loader from './loader.jsx';
import { useAdminPath } from '../paths.js';

function getTokenExpiration(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export default function PrivateRoute() {
  const { ready, isAuthed, token, logout } = useAuth();
  const { pathname } = useLocation();
  const adminPath = useAdminPath();

  // Sign out as soon as the token expires
  useEffect(() => {
    if (!token) return;

    const expiresAt = getTokenExpiration(token);

    if (!expiresAt || expiresAt <= Date.now()) {
      logout();
      return;
    }

    const timeout = setTimeout(logout, expiresAt - Date.now());

    return () => clearTimeout(timeout);
  }, [token, logout]);

  if (!isAuthed) {
    return <Navigate replace to={`${adminPath('/login')}?redirect=${encodeURIComponent(pathname)}`} />;
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-100">
        <Loader />
      </div>
    );
  }

  return <Outlet />;
}
