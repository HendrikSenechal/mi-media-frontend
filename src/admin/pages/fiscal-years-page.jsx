import { useState } from 'react';
import { useSWRConfig } from 'swr';
import { Lock, LockOpen, Unlock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { useAuth } from '../contexts/auth.js';
import { useConfirm } from '../contexts/confirm.js';
import { ADMIN_NS } from '../i18n/index.js';
import { formatMoney } from '../commissions.js';
import { isAdministrator } from '../roles.js';
import { useFiscalYear, useFiscalYears } from '../fiscal-year.js';

const goldClass =
  'flex cursor-pointer items-center justify-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';
const secondaryClass =
  'flex cursor-pointer items-center justify-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-wait disabled:opacity-60';
const muted = 'text-neutral-500 admin-dark:text-neutral-400';

/** A quarter's figures and whether it's closed, with closing or reopening it. */
function QuarterCard({ year, quarter, admin, busy, onClose, onReopen }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const money = (amount) => formatMoney(amount, i18n.language);
  const month = (index) => new Date(year, index, 1).toLocaleDateString(i18n.language, { month: 'short' });
  const first = (quarter.quarter - 1) * 3;
  const closedOn = quarter.closedAt && new Date(quarter.closedAt.replace(' ', 'T')).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <article className={`flex flex-col gap-4 rounded-card p-5 shadow-sm ${quarter.closed ? 'bg-neutral-50 admin-dark:bg-neutral-800/60' : 'bg-white admin-dark:bg-neutral-800'}`}>
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Q{quarter.quarter}</h2>
          <p className={`text-sm ${muted}`}>
            {month(first)} – {month(first + 2)} {year}
          </p>
        </div>
        <span
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${quarter.closed ? 'bg-gold-gradient text-(color:--admin-on-accent)' : 'bg-neutral-100 text-neutral-600 admin-dark:bg-white/10 admin-dark:text-neutral-300'}`}
        >
          {quarter.closed ? <Lock className="size-3" /> : <LockOpen className="size-3" />}
          {quarter.closed ? t('fiscal.quarterClosed') : t('fiscal.quarterOpen')}
        </span>
      </header>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <dt className={muted}>{t('fiscal.revenue')}</dt>
        <dd className="text-right font-semibold tabular-nums">{money(quarter.revenue)}</dd>
        <dt className={muted}>{t('fiscal.costs')}</dt>
        <dd className="text-right font-semibold tabular-nums">{money(quarter.costs)}</dd>
        <dt className={muted}>{t('fiscal.deductibleVat')}</dt>
        <dd className="text-right tabular-nums">{money(quarter.deductibleVat)}</dd>
        <dt className="border-t border-neutral-200 pt-2 font-medium admin-dark:border-neutral-700">{t('fiscal.result')}</dt>
        <dd className="border-t border-neutral-200 pt-2 text-right font-bold tabular-nums admin-dark:border-neutral-700">{money(quarter.revenue - quarter.costs)}</dd>
      </dl>

      <footer className="mt-auto flex flex-col gap-2">
        {quarter.closed && <p className={`text-xs ${muted}`}>{quarter.closedBy ? t('fiscal.closedBy', { date: closedOn, name: quarter.closedBy }) : closedOn && t('fiscal.closedOn', { date: closedOn })}</p>}
        {admin && quarter.canClose && (
          <button type="button" onClick={onClose} disabled={busy} className={goldClass}>
            <Lock className="size-4" />
            {quarter.quarter === 4 ? t('fiscal.closeYear') : t('fiscal.close')}
          </button>
        )}
        {admin && quarter.canReopen && (
          <button type="button" onClick={onReopen} disabled={busy} className={secondaryClass}>
            <Unlock className="size-4" />
            {t('fiscal.reopen')}
          </button>
        )}
      </footer>
    </article>
  );
}

/**
 * Boekjaren: the fiscal year picked in the top bar in its four quarters,
 * closed in order by an administrator; closing the fourth closes the year.
 */
export default function FiscalYearsPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { user } = useAuth();
  const confirm = useConfirm();
  const { mutate } = useSWRConfig();
  const [year] = useFiscalYear();
  const { data: years, error, isLoading } = useFiscalYears();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const admin = isAdministrator(user?.role);
  const money = (amount) => formatMoney(amount, i18n.language);

  const item = years?.find((y) => y.year === year);
  const quarters = item?.quarters ?? [1, 2, 3, 4].map((quarter) => ({ quarter, revenue: 0, costs: 0, deductibleVat: 0, closed: false }));
  const total = (key) => quarters.reduce((sum, q) => sum + q[key], 0);
  // The one to close next, when it's in another year
  const next = years?.flatMap((y) => y.quarters.filter((q) => q.canClose).map((q) => ({ year: y.year, quarter: q.quarter })))[0];

  const act = async (quarter, closing) => {
    const label = `Q${quarter.quarter} ${year}`;
    const message = closing ? (quarter.quarter === 4 ? t('fiscal.closeYearConfirm', { year }) : t('fiscal.closeConfirm', { quarter: label })) : t('fiscal.reopenConfirm', { quarter: label });
    if (!(await confirm({ message, confirmLabel: closing ? t('fiscal.close') : t('fiscal.reopen') }))) return;
    setBusy(true);
    setActionError(null);
    try {
      const url = `fiscal-years/${year}/quarters/${quarter.quarter}/close`;
      if (closing) await api.post(url, { arg: {} });
      else await api.axios.delete(url);
      // Everything can be (un)locked now
      await mutate(() => true, undefined, { revalidate: true });
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-card bg-white p-6 shadow-sm admin-dark:bg-neutral-800">
        <div className="max-w-2xl">
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            {t('fiscal.title', { year })}
            {item?.closed && <Lock className="size-5 text-neutral-400" aria-label={t('fiscal.closed')} />}
          </h1>
          <p className={`text-sm ${muted}`}>{t('fiscal.help')}</p>
        </div>
        <dl className="grid grid-cols-[auto_auto] gap-x-6 gap-y-1 text-sm">
          <dt className={muted}>{t('fiscal.revenue')}</dt>
          <dd className="text-right font-semibold tabular-nums">{money(total('revenue'))}</dd>
          <dt className={muted}>{t('fiscal.costs')}</dt>
          <dd className="text-right font-semibold tabular-nums">{money(total('costs'))}</dd>
          <dt className="font-medium">{t('fiscal.result')}</dt>
          <dd className="text-right font-bold tabular-nums">{money(total('revenue') - total('costs'))}</dd>
        </dl>
      </section>

      <ErrorMessage error={error || actionError} />
      {next && next.year !== year && admin && <p className={'rounded-item bg-amber-50 p-3 text-sm text-amber-800 admin-dark:bg-amber-500/10 admin-dark:text-amber-300'}>{t('fiscal.nextElsewhere', { quarter: `Q${next.quarter} ${next.year}` })}</p>}

      {isLoading && !years ? (
        <Loader />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quarters.map((quarter) => (
            <QuarterCard key={quarter.quarter} year={year} quarter={quarter} admin={admin} busy={busy} onClose={() => act(quarter, true)} onReopen={() => act(quarter, false)} />
          ))}
        </div>
      )}
      {!admin && <p className={`text-sm ${muted}`}>{t('fiscal.adminOnly')}</p>}
    </div>
  );
}
