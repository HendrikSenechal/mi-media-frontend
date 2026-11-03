import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { NavItems } from './sidebar.jsx';
import SnapLogo from './snap-logo.jsx';

// The menu on small screens: slides in from the left over a dimmed page.
// Always mounted, so it can slide out again instead of just disappearing.
export default function MobileNav({ open, onClose }) {
  const { t } = useTranslation(ADMIN_NS);

  useEffect(() => {
    if (!open) return undefined;

    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);

    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <div className={`fixed inset-0 z-50 md:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open} inert={!open}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
      />

      <nav
        aria-label={t('nav.menu')}
        className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-neutral-950 p-4 text-white shadow-2xl transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="mb-6 flex items-start justify-between">
          <SnapLogo className="mt-3 ml-2 h-8 w-auto" />
          <button
            type="button"
            onClick={onClose}
            title={t('nav.closeMenu')}
            aria-label={t('nav.closeMenu')}
            className="cursor-pointer rounded-full p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* The links scroll when they don't fit, with the scrollbar along the right edge */}
        <div className="-mr-4 -ml-1 flex min-h-0 flex-1 flex-col overflow-y-auto pr-4 pl-1 [scrollbar-color:rgb(255_255_255/0.2)_transparent] [scrollbar-width:thin]">
          <NavItems onNavigate={onClose} />
        </div>
      </nav>
    </div>
  );
}
