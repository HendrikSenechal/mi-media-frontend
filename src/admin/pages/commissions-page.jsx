import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Pagination, { PageSizeSelect } from '../components/pagination.jsx';
import { usePage } from '../pagination.js';
import Loader from '../components/loader.jsx';
import { CopyFormLink } from '../components/form-link.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { ASSIGNMENT_TYPE_ICONS, COMMISSION_STATUSES, formatMoney, formatSpan, profitOf, revenueOf, statusClass } from '../commissions.js';
import Select from '../components/select.jsx';
import PhotographerFilter from '../components/photographer-filter.jsx';
import { photographerColours } from '../calendar.js';
import { GREEN_TEXT } from '../tones.js';

// The table's columns on desktop; on a phone each row is two lines
const rowClass =
  'items-center gap-x-4 gap-y-1 px-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_8rem_6rem_minmax(0,1.3fr)_6rem] xl:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_8rem_6rem_minmax(0,1.3fr)_6rem_6rem_9rem]';

// By status and then by day, by day, or the last added first; remembered in this browser
const SORTS = ['status', 'date', 'created'];
const SORT_KEY = 'admin.commissionSort';
function storedSort() {
  try {
    const stored = localStorage.getItem(SORT_KEY);
    return SORTS.includes(stored) ? stored : SORTS[0];
  } catch {
    return SORTS[0];
  }
}

/**
 * Commissies: every commission, per status by day (what's next first, then
 * what's past); or only by day, or the last added first.
 */
export default function CommissionsPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  // Nothing for zero
  const amount = (value) => (value ? formatMoney(value, i18n.language) : <span className="text-neutral-400">—</span>);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState(storedSort);
  // Only commissions with a job for one of these people
  const [photographers, setPhotographers] = useState([]);
  const { data: employees } = useSWR('commissions/employees', api.getAll);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const changeSort = (value) => {
    setSort(value);
    try {
      localStorage.setItem(SORT_KEY, value);
    } catch {
      // Not remembered, still sorted now
    }
  };

  const params = new URLSearchParams({ ...(sort !== 'created' && { sort }), ...(query && { search: query }), ...(status && { status }), ...(photographers.length && { employees: photographers.join(',') }) });
  const { page, setPage, pageSize, setPageSize, onTotal, fitting, fitRef } = usePage(`${sort}|${query}|${status}|${photographers.join(',')}`);
  const { data, error, isLoading } = useSWR(`commissions?${params}&page=${page}&limit=${pageSize}`, api.getPage, {
    keepPreviousData: true,
    onSuccess: (result) => onTotal(result.total),
  });
  const commissions = data?.items;

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex min-h-18 flex-col justify-center gap-3 rounded-card bg-white admin-dark:bg-neutral-800 px-6 py-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t('commissions.title')}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CopyFormLink />
            <Link to={adminPath('/commissies/nieuw')} className="flex items-center gap-2 rounded-full border border-transparent bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400">
              <Plus className="size-4" />
              {t('commissions.add')}
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-48 flex-1">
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
          <Select look="pill" value={status} onChange={setStatus} aria-label={t('commissions.fields.status')} options={[{ value: '', label: t('commissions.allStatuses') }, ...COMMISSION_STATUSES.map((value) => ({ value, label: t(`commissions.statuses.${value}`) }))]} />
          <PhotographerFilter value={photographers} onChange={setPhotographers} employees={employees ?? []} colourOf={photographerColours(employees ?? [])} />
          <PageSizeSelect pageSize={pageSize} setPageSize={setPageSize} fitting={fitting} />
          <Select look="pill" value={sort} onChange={changeSort} aria-label={t('commissions.sort.label')} options={SORTS.map((value) => ({ value, label: t(`commissions.sort.${value}`) }))} />
        </div>
      </section>

      <ErrorMessage error={error} />

      {isLoading && !commissions ? (
        <Loader />
      ) : commissions?.length ? (
        <>
          <div className="overflow-hidden rounded-card bg-white admin-dark:bg-neutral-800 shadow-sm">
            <div className={`${rowClass} hidden border-b border-neutral-200 admin-dark:border-white/10 py-2.5 text-xs font-semibold uppercase tracking-wide text-neutral-500 admin-dark:text-neutral-400 md:grid`}>
              <span>{t('commissions.fields.title')}</span>
              <span>{t('commissions.fields.client')}</span>
              <span>{t('commissions.fields.status')}</span>
              <span>{t('commissions.columns.assignments')}</span>
              <span>{t('commissions.columns.dates')}</span>
              <span className="text-right">{t('commissions.fields.revenue')}</span>
              <span className="text-right max-xl:hidden">{t('commissions.fields.fee')}</span>
              <span className="text-right max-xl:hidden">{t('commissions.fields.profit')}</span>
            </div>
            <ul ref={fitRef} className="divide-y divide-neutral-100 admin-dark:divide-white/5">
              {commissions.map((commission) => (
                <li key={commission.id}>
                  <Link to={adminPath(`/commissies/${commission.id}`)} className={`${rowClass} grid grid-cols-[minmax(0,1fr)_auto] py-3 text-sm transition hover:bg-neutral-50 admin-dark:hover:bg-white/5`}>
                    <span className="truncate font-semibold">{commission.title}</span>
                    <span className="truncate text-neutral-600 admin-dark:text-neutral-300 max-md:order-3">{commission.client.name}</span>
                    <span className="max-md:order-2 max-md:justify-self-end">
                      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(commission.status)}`}>{t(`commissions.statuses.${commission.status}`)}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-neutral-500 admin-dark:text-neutral-400 max-md:hidden" title={t('commissions.assignmentCount', { count: commission.assignmentCount })}>
                      {commission.assignmentCount}
                      {commission.assignmentTypes.map((type) => {
                        const Icon = ASSIGNMENT_TYPE_ICONS[type];
                        return <Icon key={type} className="size-3.5" aria-label={t(`commissions.assignmentTypes.${type}`)} />;
                      })}
                    </span>
                    <span className="truncate text-neutral-500 admin-dark:text-neutral-400 max-md:order-4 max-md:justify-self-end">
                      {formatSpan(commission.firstStart, commission.lastEnd, i18n.language)}
                    </span>
                    <span className="text-right tabular-nums max-md:hidden">
                      {amount(revenueOf(commission))}
                    </span>
                    <span className="text-right tabular-nums max-xl:hidden">{amount(commission.totalFees)}</span>
                    <span className={`text-right font-medium tabular-nums max-xl:hidden ${profitOf(commission) < 0 ? 'text-red-700 admin-dark:text-red-300' : GREEN_TEXT}`}>{amount(profitOf(commission))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <Pagination page={page} total={data.total} setPage={setPage} pageSize={pageSize} />
        </>
      ) : (
        <div className="rounded-card bg-white admin-dark:bg-neutral-800 p-8 text-center text-sm text-neutral-500 admin-dark:text-neutral-400 shadow-sm">
          {query || status || photographers.length ? t('commissions.noneFound') : t('commissions.none')}
        </div>
      )}
    </div>
  );
}
