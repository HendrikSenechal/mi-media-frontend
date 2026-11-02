import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { Building2, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { ADMIN_NS } from '../i18n/index.js';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-2 pl-9 pr-3 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';

/** Pick a client by searching; `value` is { id, name } or null. */
export default function ClientSelect({ id, invalid, value, onChange, disabled }) {
  const { t } = useTranslation(ADMIN_NS);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: clients } = useSWR(query ? `clients?status=all&search=${encodeURIComponent(query)}` : null, api.getAll);

  if (value) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-neutral-200 admin-dark:border-neutral-700 px-3 py-2">
        <Building2 className="size-4 shrink-0 text-neutral-400" />
        <span className="flex-1 truncate font-medium">{value.name}</span>
        {!disabled && (
          <button type="button" onClick={() => onChange(null)} aria-label={t('commissions.clear')} className="cursor-pointer text-neutral-400 transition hover:text-neutral-700 admin-dark:hover:text-white">
            <X className="size-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
      <input id={id} {...invalid} type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('requests.findClient')} aria-label={t('requests.findClient')} className={inputClass} />
      {query && clients && (
        <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-neutral-200 admin-dark:border-neutral-700 bg-white admin-dark:bg-neutral-800 py-1 shadow-lg">
          {clients.length === 0 && <li className="px-3 py-2 text-sm text-neutral-500">{t('clients.noneFound')}</li>}
          {clients.map((client) => (
            <li key={client.id}>
              <button
                type="button"
                onClick={() => {
                  onChange({ id: client.id, name: client.name });
                  setSearch('');
                }}
                className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm hover:bg-neutral-100 admin-dark:hover:bg-white/10"
              >
                <Building2 className="size-4 shrink-0 text-neutral-400" />
                <span className="truncate">{client.name}</span>
                {client.city && <span className="ml-auto shrink-0 text-xs text-neutral-500">{client.city}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
