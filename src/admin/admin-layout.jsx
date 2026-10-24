import { useCallback, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './components/sidebar.jsx';
import MobileNav from './components/mobile-nav.jsx';
import Topbar from './components/topbar.jsx';

export default function AdminLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  return (
    <div className="flex h-screen bg-neutral-100 admin-dark:bg-neutral-900 text-neutral-900 admin-dark:text-neutral-100">
      <Sidebar />
      <MobileNav open={mobileNavOpen} onClose={closeMobileNav} />

      <div className="flex-1 overflow-auto">
        <Topbar onOpenMenu={() => setMobileNavOpen(true)} />
        <Outlet />
      </div>
    </div>
  );
}
