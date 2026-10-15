import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronDown, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/auth.js';

const ROLE_LABELS = {
  ADMINISTRATOR: 'Beheerder',
  EDITOR: 'Redacteur',
};

export default function Topbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const pathParts = pathname.split('/').filter(Boolean);
  const breadcrumbItems = pathParts.map((part, index) => ({
    label: part.charAt(0).toUpperCase() + part.slice(1),
    path: `/${pathParts.slice(0, index + 1).join('/')}`,
  }));

  // Close the profile menu on a click outside it
  useEffect(() => {
    if (!menuOpen) return;

    const onClick = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);

    return () => document.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const initials = `${user?.name?.[0] ?? ''}${user?.lastname?.[0] ?? ''}`.toUpperCase() || '?';

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-2 shadow-sm">
      <div className="flex items-center gap-3 text-xl font-semibold">
        <button
          type="button"
          onClick={() => navigate(-1)}
          title="Terug"
          className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-neutral-200 transition hover:bg-neutral-100"
        >
          <ArrowLeft className="size-5" />
        </button>

        {breadcrumbItems.map((item, index) => {
          const isLast = index === breadcrumbItems.length - 1;

          return (
            <span key={item.path} className="flex items-center gap-2">
              {isLast
                ? <span>{item.label}</span>
                : <Link to={item.path} className="text-neutral-500 transition hover:text-neutral-900">{item.label}</Link>}
              {!isLast && <span className="text-neutral-400">›</span>}
            </span>
          );
        })}
      </div>

      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex cursor-pointer items-center gap-3 rounded-full border border-neutral-200 bg-neutral-50 py-1 pr-2 pl-5 transition hover:bg-neutral-100"
        >
          <span className="flex flex-col text-right leading-tight">
            <span className="font-semibold">{user ? `${user.name} ${user.lastname}` : '—'}</span>
            <span className="text-sm text-neutral-500">{ROLE_LABELS[user?.role] ?? user?.role ?? '—'}</span>
          </span>
          <span className="flex size-11 items-center justify-center rounded-full bg-gold-gradient font-bold text-white">
            {initials}
          </span>
          <ChevronDown className={`size-4 text-neutral-500 transition ${menuOpen ? 'rotate-180' : ''}`} />
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-neutral-200 bg-white p-1 shadow-lg">
            <div className="truncate px-3 py-2 text-sm text-neutral-500">{user?.email}</div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
            >
              Log uit
              <LogOut className="size-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
