import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/auth.js';
import { useAdminPath } from '../paths.js';
import Loader from './loader.jsx';

/**
 * Only shows its pages to roles that `allow` lets in (see roles.js); others
 * go to the dashboard. The backend refuses their requests anyway, this keeps
 * them from landing on a page full of errors.
 */
export default function RequireRole({ allow }) {
  const { user } = useAuth();
  const adminPath = useAdminPath();

  if (!user) return <Loader />;
  if (!allow(user.role)) return <Navigate replace to={adminPath('/dashboard')} />;
  return <Outlet />;
}
