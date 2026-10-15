import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { AuthProvider } from './contexts/auth-context.jsx';

// Shared parent of every admin route (/login, /dashboard...). Only these
// routes load the auth code, so the public site's bundle stays the same.
export default function AdminRoot() {
  useEffect(() => {
    document.title = 'Mirco Photo - Beheer';
    document.documentElement.lang = 'nl';

    // Keep the admin out of search engines
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);

    return () => robots.remove();
  }, []);

  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}
