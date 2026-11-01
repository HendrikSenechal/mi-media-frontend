import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { Briefcase, ChevronRight, Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Pagination from '../components/pagination.jsx';
import { usePagination } from '../pagination.js';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { ASSIGNMENT_TYPE_ICONS, COMMISSION_STATUSES, formatMoney, formatSpan, statusClass } from '../commissions.js';

const selectClass =
  'cursor-pointer rounded-full border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 h-8.5 px-3 py-1.5 text-sm outline-none transition focus:border-gold-300';
const optionClass = 'bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white';

/** Commissies: every commission, newest first. */
export default function CommissionsPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams({ ...(query && { search: query }), ...(status && { status }) });
  const { data: commissions, error, isLoading } = useSWR(`commissions?${params}`, api.getAll, { keepPreviousData: true });
  const { pageItems, ...pager } = usePagination(commissions, `${query}|${status}`);

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-col gap-3 rounded-2xl bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t('commissions.title')}</h1>
          </div>
          <Link to={adminPath('/commissies/nieuw')} className="flex items-center gap-2 rounded-full border border-transparent bg-linear-to-r from-gold-100 to-gold-400 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-500 hover:to-gold-200">
            <Plus className="size-4" />
            {t('commissions.add')}
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('commissions.search')}
              aria-label={t('commissions.search')}
              className="w-full rounded-full border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-1.5 pl-9 pr-3 text-sm outline-none transition focus:border-gold-300"
            />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t('commissions.fields.status')} className={selectClass}>
            <option value="" className={optionClass}>{t('commissions.allStatuses')}</option>
            {COMMISSION_STATUSES.map((value) => <option key={value} value={value} className={optionClass}>{t(`commissions.statuses.${value}`)}</option>)}
          </select>
        </div>
      </section>

      <ErrorMessage error={error} />

      {isLoading && !commissions ? (
        <Loader />
      ) : commissions?.length ? (
        <>
          <ul className="flex flex-col gap-1 rounded-2xl bg-white admin-dark:bg-neutral-800 p-2 shadow-sm">
            {pageItems.map((commission) => {
              return (
                <li key={commission.id}>
                  <Link to={adminPath(`/commissies/${commission.id}`)} className="flex items-center gap-4 rounded-xl p-4 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10">
                      <Briefcase className="size-4.5 text-neutral-500 admin-dark:text-neutral-300" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        <span className="truncate">{commission.title}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(commission.status)}`}>{t(`commissions.statuses.${commission.status}`)}</span>
                      </p>
                      <p className="flex flex-wrap items-center gap-x-2 text-sm text-neutral-500 admin-dark:text-neutral-400">
                        <span className="truncate">{commission.client.name} · {t('commissions.assignmentCount', { count: commission.assignmentCount })}</span>
                        {commission.assignmentTypes.map((type) => {
                          const Icon = ASSIGNMENT_TYPE_ICONS[type];
                          return (
                            <span key={type} className="flex items-center gap-1 text-xs">
                              <Icon className="size-3.5" />
                              {t(`commissions.assignmentTypes.${type}`)}
                            </span>
                          );
                        })}
                      </p>
                    </div>
                    <span className="hidden shrink-0 text-right text-sm text-neutral-500 admin-dark:text-neutral-400 md:block">
                      {formatSpan(commission.firstStart, commission.lastEnd, i18n.language)}
                      {commission.totalAmount > 0 && <span className="block text-xs">{formatMoney(commission.totalAmount, i18n.language)}</span>}
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-neutral-400" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <Pagination {...pager} />
        </>
      ) : (
        <div className="rounded-2xl bg-white admin-dark:bg-neutral-800 p-8 text-center text-sm text-neutral-500 admin-dark:text-neutral-400 shadow-sm">
          {query || status ? t('commissions.noneFound') : t('commissions.none')}
        </div>
      )}
    </div>
  );
}
