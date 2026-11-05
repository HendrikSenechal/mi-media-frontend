import { useEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import { Briefcase, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { ADMIN_NS } from '../i18n/index.js';
import { statusClass } from '../commissions.js';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-2 pl-9 pr-3 outline-none transition focus:border-gold-300';

/**
 * Pick a commission by searching its title or client; `value` is { id, name }
 * or null. Opened without a search, it lists the latest commissions.
 * Arrow keys move through the list, Enter picks, Escape closes.
 */
export default function CommissionSelect({ id, value, onChange }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 200);
    return () => clearTimeout(timer);
  }, [search]);

  const key = open ? `commissions?limit=8${query ? `&search=${encodeURIComponent(query)}` : ''}` : null;
  const { data: commissions, isLoading } = useSWR(key, api.getAll, { keepPreviousData: true });
  const items = commissions ?? [];

  // Back to the first match when the matches change
  useEffect(() => setActive(0), [query]);
  // The highlighted match stays in view
  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const pick = (commission) => {
    onChange({ id: commission.id, name: commission.title });
    setSearch('');
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      if (items.length) setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length);
    } else if (e.key === 'Enter' && open) {
      // Picks, rather than saving the form
      e.preventDefault();
      if (items[active]) pick(items[active]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
    }
  };

  const shortDate = (value) => new Date(value).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' });

  if (value) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-neutral-200 admin-dark:border-neutral-700 px-3 py-2">
        <Briefcase className="size-4 shrink-0 text-neutral-400" />
        <span className="flex-1 truncate font-medium">{value.name}</span>
        <button type="button" onClick={() => onChange(null)} aria-label={t('commissions.clear')} title={t('commissions.clear')} className="cursor-pointer text-neutral-400 transition hover:text-neutral-700 admin-dark:hover:text-white">
          <X className="size-4" />
        </button>
      </div>
    );
  }

  const listId = `${id}-list`;
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
      <input
        id={id}
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && items[active] ? `${listId}-${items[active].id}` : undefined}
        autoComplete="off"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        placeholder={t('costs.findCommission')}
        className={inputClass}
      />
      {open && (
        <ul ref={listRef} id={listId} role="listbox" className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-neutral-200 admin-dark:border-neutral-700 bg-white admin-dark:bg-neutral-800 py-1 shadow-lg">
          {!query && items.length > 0 && <li className="px-3 pt-1 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">{t('costs.latestCommissions')}</li>}
          {isLoading && !commissions && <li className="px-3 py-2 text-sm text-neutral-500">{t('common.loading')}</li>}
          {commissions && items.length === 0 && <li className="px-3 py-2 text-sm text-neutral-500">{t('costs.noCommissionFound')}</li>}
          {items.map((commission, i) => (
            <li
              key={commission.id}
              id={`${listId}-${commission.id}`}
              role="option"
              aria-selected={i === active}
              // Keeps the focus in the input, so the pick isn't lost to its blur
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(commission)}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2 text-sm ${i === active ? 'bg-neutral-100 admin-dark:bg-white/10' : ''}`}
            >
              <Briefcase className="size-4 shrink-0 text-neutral-400" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{commission.title}</span>
                <span className="block truncate text-xs text-neutral-500 admin-dark:text-neutral-400">
                  {[commission.client?.name, commission.firstStart && shortDate(commission.firstStart)].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(commission.status)}`}>{t(`commissions.statuses.${commission.status}`)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
