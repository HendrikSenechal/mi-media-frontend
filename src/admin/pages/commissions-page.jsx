import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { ChevronRight, FileText, Plus, Repeat, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { COMMISSION_STATUSES, formatMoney, formatSpan, statusClass } from '../commissions.js';

const selectClass =
  'cursor-pointer rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-2 text-sm outline-none transition focus:border-gold-300';
const optionClass = 'bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white';

/** Commissies: every project and contract, newest first. */
export default function CommissionsPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams({ ...(query && { search: query }), ...(status && { status }), ...(type && { type }) });
  const { data: commissions, error, isLoading } = useSWR(`commissions?${params}`, api.getAll, { keepPreviousData: true });

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">{t('commissions.title')}</h1>
          <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('commissions.subtitle')}</p>
        </div>
        <Link to={adminPath('/commissies/nieuw')} className="flex items-center gap-2 rounded-full bg-linear-to-r from-gold-100 to-gold-400 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-500 hover:to-gold-200">
          <Plus className="size-4" />
          {t('commissions.add')}
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white admin-dark:bg-neutral-800 p-4 shadow-sm">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('commissions.search')}
            aria-label={t('commissions.search')}
            className="w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-2 pl-9 pr-3 outline-none transition focus:border-gold-300"
          />
        </div>
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label={t('commissions.fields.type')} className={selectClass}>
          <option value="" className={optionClass}>{t('commissions.allTypes')}</option>
          <option value="project" className={optionClass}>{t('commissions.types.project')}</option>
          <option value="contract" className={optionClass}>{t('commissions.types.contract')}</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t('commissions.fields.status')} className={selectClass}>
          <option value="" className={optionClass}>{t('commissions.allStatuses')}</option>
          {COMMISSION_STATUSES.map((value) => <option key={value} value={value} className={optionClass}>{t(`commissions.statuses.${value}`)}</option>)}
        </select>
      </div>

      <ErrorMessage error={error} />

      {isLoading && !commissions ? (
        <Loader />
      ) : commissions?.length ? (
        <ul className="flex flex-col gap-1 rounded-2xl bg-white admin-dark:bg-neutral-800 p-2 shadow-sm">
          {commissions.map((commission) => {
            const Icon = commission.type === 'contract' ? Repeat : FileText;
            const amount = commission.type === 'contract' ? commission.rateAmount : commission.quoteAmount;
            return (
              <li key={commission.id}>
                <Link to={adminPath(`/commissies/${commission.id}`)} className="flex items-center gap-4 rounded-xl p-4 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10">
                    <Icon className="size-4.5 text-neutral-500 admin-dark:text-neutral-300" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <span className="truncate">{commission.title}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(commission.status)}`}>{t(`commissions.statuses.${commission.status}`)}</span>
                    </p>
                    <p className="truncate text-sm text-neutral-500 admin-dark:text-neutral-400">
                      {commission.client.name} · {t('commissions.assignmentCount', { count: commission.assignmentCount })}
                    </p>
                  </div>
                  <span className="hidden shrink-0 text-right text-sm text-neutral-500 admin-dark:text-neutral-400 md:block">
                    {formatSpan(commission.firstStart, commission.lastEnd, i18n.language)}
                    {amount !== null && (
                      <span className="block text-xs">
                        {formatMoney(amount, i18n.language)}{commission.type === 'contract' && ` ${t('commissions.perAssignment')}`}
                      </span>
                    )}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-neutral-400" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-2xl bg-white admin-dark:bg-neutral-800 p-8 text-center text-sm text-neutral-500 admin-dark:text-neutral-400 shadow-sm">
          {query || status || type ? t('commissions.noneFound') : t('commissions.none')}
        </div>
      )}
    </div>
  );
}
