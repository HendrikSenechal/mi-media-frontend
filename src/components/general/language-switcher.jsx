import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import FlagIcon from './flag-icon.jsx';
import { languages } from '../../api/site.js';

const variants = {
  light: {
    button: 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500 hover:text-neutral-800',
    menu: 'border-neutral-200 bg-white',
    item: 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-800',
  },
  dark: {
    button: 'border-gray-500 bg-neutral-900 text-gray-400 uppercase hover:border-white hover:text-white',
    menu: 'border-white/20 bg-neutral-900',
    item: 'text-gray-300 hover:bg-white/10 hover:text-white',
  },
};

// Language dropdown: swaps the /:lang segment of the current URL, so the
// visitor stays on the same page in the other language. `placement`: open
// the menu below the button ('bottom') or above it ('top').
export default function LanguageSwitcher({ variant = 'light', placement = 'bottom' }) {
  const { i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const styles = variants[variant];

  const current = languages.find((l) => l.code === i18n.resolvedLanguage) ?? languages[1];

  const changeLanguage = (code) => {
    const parts = location.pathname.split('/');
    parts[1] = code;
    navigate(parts.join('/') || `/${code}`);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1 text-sm transition ${styles.button}`}
      >
        <FlagIcon lang={current.code} />
        <span>{current.label}</span>
        <ChevronDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
      </button>

      {open ? (
        <div
          className={`absolute left-1/2 z-50 ${placement === 'top' ? 'bottom-full mb-2' : 'mt-2'} w-40 -translate-x-1/2 overflow-hidden rounded-xl border shadow-lg sm:left-auto sm:right-0 sm:translate-x-0 ${styles.menu}`}
        >
          {languages.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => changeLanguage(l.code)}
              className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 transition ${styles.item}`}
            >
              <FlagIcon lang={l.code} />
              <span>{l.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
