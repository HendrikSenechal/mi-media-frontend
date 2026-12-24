import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, MapPin, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { placeAsAddress, searchPlaces } from '../google-maps.js';
import { ADMIN_NS } from '../i18n/index.js';

// Wait for a pause in typing, and a few letters, before asking
const DEBOUNCE_MS = 350;
const MIN_LENGTH = 3;

/**
 * Address lookup: suggestions while typing (Google Maps, also
 * by a place's name); picking one hands its parts and coordinates to `onSelect`.
 * With `keepChoice` the picked address stays in the field (one field for
 * the address), and emptying it calls `onClear`.
 */
export default function AddressSearch({ onSelect, disabled, initialQuery = '', keepChoice = false, onClear, id }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const [query, setQuery] = useState(initialQuery);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [picking, setPicking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);
  const boxRef = useRef(null);
  // The address picked last: shown in the field, not searched again
  const picked = useRef(keepChoice ? initialQuery : null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < MIN_LENGTH || query === picked.current) {
      setItems([]);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setFailed(false);
      try {
        const places = await searchPlaces(q, i18n.language);
        if (cancelled) return;
        setItems(places);
        setActive(-1);
        setOpen(true);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setItems([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      cancelled = true;
    };
  }, [query, i18n.language]);

  // Close the list on a click elsewhere
  useEffect(() => {
    const onDown = (e) => {
      if (!boxRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const choose = async (item) => {
    if (picking) return;
    setPicking(true);
    setFailed(false);
    setOpen(false);
    try {
      const address = await placeAsAddress(item.placeId, i18n.language);
      onSelect(address);
      picked.current = keepChoice ? address.label : null;
      setQuery(keepChoice ? address.label : '');
      setItems([]);
    } catch {
      setFailed(true);
    } finally {
      setPicking(false);
    }
  };

  const onKeyDown = (e) => {
    if (!open || !items.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (i + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      choose(items[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={boxRef} className="relative">
      {keepChoice && query && query === picked.current ? (
        <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gold-300" />
      ) : (
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
      )}
      <input
        type="search"
        value={query}
        id={id}
        onChange={(e) => {
          setQuery(e.target.value);
          if (keepChoice && !e.target.value.trim()) {
            picked.current = null;
            onClear?.();
          }
        }}
        onFocus={() => items.length && setOpen(true)}
        onKeyDown={onKeyDown}
        disabled={disabled || picking}
        placeholder={t('clients.addressSearch')}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls="address-suggestions"
        className="w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-2 pl-9 pr-9 outline-none transition focus:border-gold-300"
      />
      {(loading || picking) && <LoaderCircle className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-neutral-400" />}

      {failed && <p className="mt-1 text-xs text-amber-600 admin-dark:text-amber-400">{t('clients.addressSearchFailed')}</p>}

      {open && query.trim().length >= MIN_LENGTH && !loading && (
        <ul
          id="address-suggestions"
          role="listbox"
          className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-neutral-200 admin-dark:border-neutral-700 bg-white admin-dark:bg-neutral-800 py-1 shadow-lg"
        >
          {items.length === 0 && <li className="px-3 py-2 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('clients.addressNone')}</li>}
          {items.map((item, i) => (
            <li key={item.placeId} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(item)}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full cursor-pointer items-start gap-2 px-3 py-2 text-left text-sm ${i === active ? 'bg-neutral-100 admin-dark:bg-white/10' : ''}`}
              >
                <MapPin className="mt-0.5 size-4 shrink-0 text-neutral-400" />
                <span className="min-w-0">
                  <span className="block font-medium">{item.name}</span>
                  {item.detail && <span className="block text-xs text-neutral-500 admin-dark:text-neutral-400">{item.detail}</span>}
                </span>
              </button>
            </li>
          ))}
          {items.length > 0 && <li className="px-3 pt-1 text-right text-[10px] text-neutral-400">{t('commissions.poweredByGoogle')}</li>}
        </ul>
      )}
    </div>
  );
}
