import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { Building2, ChevronRight, MapPin, Plus, Search, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Pagination, { PageSizeSelect } from '../components/pagination.jsx';
import { usePage } from '../pagination.js';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { formatAddress } from '../clients.js';

const STATUSES = ['active', 'inactive', 'all'];

const buttonClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-transparent bg-linear-to-r from-gold-100 to-gold-400 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-500 hover:to-gold-200';

/** Klanten: every client, searchable, active ones by default. */
export default function ClientsPage() {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('active');

  // Ask the backend once typing pauses
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams({ status, ...(query && { search: query }) });
  const { page, setPage, pageSize, setPageSize, onTotal } = usePage(`${query}|${status}`);
  const { data, error, isLoading } = useSWR(`clients?${params}&page=${page}&limit=${pageSize}`, api.getPage, {
    keepPreviousData: true,
    onSuccess: (result) => onTotal(result.total),
  });
  const clients = data?.items;

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-col gap-3 rounded-2xl bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t('clients.title')}</h1>
          </div>
          <Link to={adminPath('/klanten/nieuw')} className={buttonClass}>
            <Plus className="size-4" />
            {t('clients.add')}
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('clients.search')}
              aria-label={t('clients.search')}
              className="w-full rounded-full border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-1.5 pl-9 pr-3 text-sm outline-none transition focus:border-gold-300"
            />
          </div>
          <div className="flex rounded-full border border-neutral-200 admin-dark:border-neutral-700 p-0.5" role="group" aria-label={t('clients.status')}>
            {STATUSES.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatus(value)}
                aria-pressed={status === value}
                className={`cursor-pointer rounded-full px-3 py-1 text-sm font-medium transition ${
                  status === value ? 'bg-neutral-900 text-white admin-dark:bg-white admin-dark:text-neutral-900' : 'text-neutral-600 admin-dark:text-neutral-300 hover:bg-neutral-100 admin-dark:hover:bg-white/10'
                }`}
              >
                {t(`clients.statuses.${value}`)}
              </button>
            ))}
          </div>
          <PageSizeSelect pageSize={pageSize} setPageSize={setPageSize} />
        </div>
      </section>

      <ErrorMessage error={error} />

      {isLoading && !clients ? (
        <Loader />
      ) : clients?.length ? (
        <>
          <ul className="flex flex-col gap-1 rounded-2xl bg-white admin-dark:bg-neutral-800 p-2 shadow-sm">
            {clients.map((client) => {
              const Icon = client.type === 'company' ? Building2 : User;
              const address = formatAddress(client);
              return (
                <li key={client.id}>
                  <Link
                    to={adminPath(`/klanten/${client.id}`)}
                    className={`flex items-center gap-4 rounded-xl p-4 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5 ${client.isActive ? '' : 'opacity-60'}`}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10">
                      <Icon className="size-4.5 text-neutral-500 admin-dark:text-neutral-300" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        <span className="truncate">{client.name}</span>
                        {!client.isActive && (
                          <span className="rounded-full bg-neutral-100 admin-dark:bg-white/10 px-2 py-0.5 text-[11px] font-medium">{t('clients.inactive')}</span>
                        )}
                      </p>
                      <p className="truncate text-sm text-neutral-500 admin-dark:text-neutral-400">
                        {[client.contactName, client.email].filter(Boolean).join(' · ') || t(`clients.types.${client.type}`)}
                      </p>
                    </div>
                    {address && (
                      <span className="hidden max-w-64 items-center gap-1.5 truncate text-sm text-neutral-500 admin-dark:text-neutral-400 md:flex">
                        <MapPin className="size-3.5 shrink-0" />
                        <span className="truncate">{client.city || address}</span>
                      </span>
                    )}
                    <ChevronRight className="size-4 shrink-0 text-neutral-400" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <Pagination page={page} total={data.total} setPage={setPage} pageSize={pageSize} />
        </>
      ) : (
        <div className="rounded-2xl bg-white admin-dark:bg-neutral-800 p-8 text-center text-sm text-neutral-500 admin-dark:text-neutral-400 shadow-sm">
          {query || status !== 'active' ? t('clients.noneFound') : t('clients.none')}
        </div>
      )}
    </div>
  );
}
