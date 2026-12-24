import { useCallback, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './components/sidebar.jsx';
import MobileNav from './components/mobile-nav.jsx';
import Topbar from './components/topbar.jsx';
import AppStatus from './components/app-status.jsx';
import { ConfirmProvider } from './contexts/confirm-context.jsx';
import { useTrail } from './trail.js';
import { UnsavedProvider } from './contexts/unsaved-context.jsx';

export default function AdminLayout() {
  useTrail();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  return (
    <div className="flex h-screen bg-neutral-100 admin-dark:bg-neutral-900 text-neutral-900 admin-dark:text-neutral-100">
      <ConfirmProvider>
        <UnsavedProvider>
          <Sidebar />
          <MobileNav open={mobileNavOpen} onClose={closeMobileNav} />

          <div className="flex min-w-0 flex-1 flex-col">
            {/* Above the scrolling screen, so "offline" stays in view */}
            <AppStatus />
            {/* Above the scrolling screen too, so its scrollbar starts below it
                and the bar keeps its width */}
            <Topbar onOpenMenu={() => setMobileNavOpen(true)} />
            <div data-work-area className="flex-1 overflow-auto">
              <Outlet />
            </div>
          </div>
        </UnsavedProvider>
      </ConfirmProvider>
    </div>
  );
}
