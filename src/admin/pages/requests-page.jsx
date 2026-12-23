import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { Building2, CalendarClock, ChevronRight, MessageSquare, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Pagination, { PageSizeSelect } from '../components/pagination.jsx';
import { usePage } from '../pagination.js';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { formatReceived, requestName } from '../requests.js';
import { CopyFormLink } from '../components/form-link.jsx';

const STATUSES = ['new', 'handled', 'converted', 'all'];

/** Aanvragen: everything sent with the website's contact form, newest first. */
export default function RequestsPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('new');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams({ status, ...(query && { search: query }) });
  const { page, setPage, pageSize, setPageSize, onTotal, fitting, fitRef } = usePage(`${query}|${status}`);
  const { data, error, isLoading } = useSWR(`requests?${params}&page=${page}&limit=${pageSize}`, api.getPage, {
    keepPreviousData: true,
    onSuccess: (result) => onTotal(result.total),
  });
  const requests = data?.items;

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex min-h-18 flex-col justify-center gap-3 rounded-card bg-white admin-dark:bg-neutral-800 px-6 py-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">{t('requests.title')}</h1>
          {/* The form on its own, to send to anyone */}
          <CopyFormLink />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('requests.search')}
              aria-label={t('requests.search')}
              className="w-full rounded-full border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-1.5 pl-9 pr-3 text-sm outline-none transition focus:border-gold-300"
            />
          </div>
          <div className="flex rounded-full border border-neutral-200 admin-dark:border-neutral-700 p-0.5" role="group" aria-label={t('requests.status')}>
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
                {t(`requests.statuses.${value}`)}
              </button>
            ))}
          </div>
          <PageSizeSelect pageSize={pageSize} setPageSize={setPageSize} fitting={fitting} />
        </div>
      </section>

      <ErrorMessage error={error} />

      {isLoading && !requests ? (
        <Loader />
      ) : requests?.length ? (
        <>
          <ul ref={fitRef} className="flex flex-col gap-1 rounded-card bg-white admin-dark:bg-neutral-800 p-2 shadow-sm">
            {requests.map((request) => {
              const Icon = request.type === 'booking' ? CalendarClock : MessageSquare;
              return (
                <li key={request.id}>
                  <Link
                    to={adminPath(`/aanvragen/${request.id}`)}
                    // Turned into a commission: done here, shown greyed out
                    className={`flex items-center gap-4 rounded-item p-4 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5 ${request.status === 'converted' ? 'opacity-55 grayscale' : ''}`}
                  >
                    <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10">
                      <Icon className="size-4.5 text-neutral-500 admin-dark:text-neutral-300" />
                      {request.status === 'new' && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-(--admin-complement) ring-2 ring-white admin-dark:ring-neutral-800" aria-label={t('requests.statuses.new')} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`flex flex-wrap items-center gap-x-2 ${request.status === 'new' ? 'font-bold' : 'font-semibold'}`}>
                        <span className="truncate">{requestName(request)}</span>
                        {request.companyName && <span className="truncate text-sm font-normal text-neutral-500 admin-dark:text-neutral-400">· {request.companyName}</span>}
                      </p>
                      <p className="truncate text-sm text-neutral-500 admin-dark:text-neutral-400">{request.message}</p>
                    </div>
                    <span className="hidden shrink-0 text-right text-xs text-neutral-500 admin-dark:text-neutral-400 md:block">
                      {formatReceived(request.createdAt, i18n.language)}
                      <span className="mt-1 flex items-center justify-end gap-1">
                        {request.status === 'converted' && (
                          <span className="rounded-full bg-neutral-100 admin-dark:bg-white/10 px-2 py-0.5 text-[11px] font-medium">{t('requests.statuses.converted')}</span>
                        )}
                        {request.client ? (
                          <span className="flex items-center gap-1 rounded-full bg-neutral-100 admin-dark:bg-white/10 px-2 py-0.5 text-[11px] font-medium text-neutral-700 admin-dark:text-neutral-200">
                            <Building2 className="size-3" />
                            <span className="max-w-40 truncate">{request.client.name}</span>
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-50 admin-dark:bg-amber-950/40 px-2 py-0.5 text-[11px] font-medium text-amber-700 admin-dark:text-amber-300">{t('requests.noClient')}</span>
                        )}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-neutral-400" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <Pagination page={page} total={data.total} setPage={setPage} pageSize={pageSize} />
        </>
      ) : (
        <div className="rounded-card bg-white admin-dark:bg-neutral-800 p-8 text-center text-sm text-neutral-500 admin-dark:text-neutral-400 shadow-sm">
          {query ? t('requests.noneFound') : t(`requests.none.${status}`)}
        </div>
      )}
    </div>
  );
}
