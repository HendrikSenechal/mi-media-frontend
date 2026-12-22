import { useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { Check, HandCoins, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Field from '../components/field.jsx';
import Figure from '../components/figure.jsx';
import Loader from '../components/loader.jsx';
import { ListPager } from '../components/pagination.jsx';
import { usePagedItems } from '../pagination.js';
import { useConfirm } from '../contexts/confirm.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { formatDay, formatMoney, today } from '../commissions.js';
import DateInput from '../components/date-input.jsx';

const goldClass =
  'flex cursor-pointer items-center justify-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';
const secondaryClass =
  'flex cursor-pointer items-center justify-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-wait disabled:opacity-60';
const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300';
const muted = 'text-neutral-500 admin-dark:text-neutral-400';
const DUE = 'bg-amber-50 text-amber-700 admin-dark:bg-amber-950/40 admin-dark:text-amber-300';
const NOT_YET = 'bg-neutral-100 text-neutral-700 admin-dark:bg-white/10 admin-dark:text-neutral-200';

// Every cached view a fee shows up in
const isAffectedKey = (key) => typeof key === 'string' && key.startsWith('commissions');

/** One person: their open fees, a job a row, paid one by one or all that's due at once. */
function PersonCard({ person, busy, onPay }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const money = (amount) => formatMoney(amount, i18n.language);
  const name = `${person.employee.name} ${person.employee.lastname}`.trim();
  const due = person.jobs.filter((job) => job.due);
  const { items: jobs, ...pager } = usePagedItems(person.jobs, person.employee.id);

  return (
    <section className="overflow-hidden rounded-card bg-white shadow-sm admin-dark:bg-neutral-800">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-5 py-3 admin-dark:border-white/5">
        <div className="min-w-0">
          <h2 className="truncate font-bold">{name}</h2>
          <p className={`text-sm ${muted}`}>
            {t('fees.personTotals', { open: money(person.open), due: money(person.due) })}
          </p>
        </div>
        {due.length > 0 && (
          <button type="button" onClick={() => onPay(due, name)} disabled={busy} className={goldClass}>
            <Check className="size-4" />
            {t('fees.payAllDue', { amount: money(person.due) })}
          </button>
        )}
      </header>
      <ul className="divide-y divide-neutral-100 admin-dark:divide-white/5">
        {jobs.map((job) => (
          <li key={job.assignmentId} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
            <div className="min-w-0 flex-1">
              <Link to={adminPath(`/commissies/${job.commissionId}`)} className="block truncate font-medium underline-offset-2 hover:underline">
                {job.assignmentTitle} · {job.commissionTitle}
              </Link>
              <p className={`text-sm ${muted}`}>{job.lastEnd ? t('fees.lastDay', { date: formatDay(job.lastEnd, i18n.language) }) : t('myJobs.noDays')}</p>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${job.due ? DUE : NOT_YET}`}>{job.due ? t('fees.due') : t('fees.notYet')}</span>
            <span className="w-28 text-right tabular-nums">
              <span className="block font-semibold">{money(job.fee + job.travelFee)}</span>
              {job.travelFee > 0 && job.fee > 0 && <span className={`block text-xs ${muted}`}>{t('fees.split', { fee: money(job.fee), travel: money(job.travelFee) })}</span>}
            </span>
            <button type="button" onClick={() => onPay([job], name)} disabled={busy} className={secondaryClass}>
              {t('fees.markPaid')}
            </button>
          </li>
        ))}
      </ul>
      <ListPager {...pager} />
    </section>
  );
}

/**
 * Vergoedingen: what's still owed to the ones doing the jobs (mostly
 * subcontractors), per person. Due once the job is done or delivered; the
 * payment itself goes through the bank, this only keeps track.
 */
export default function FeesPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const { mutate } = useSWRConfig();
  const { data, error, isLoading } = useSWR('commissions/fees', api.getById);
  const [paidAt, setPaidAt] = useState(today);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const money = (amount) => formatMoney(amount, i18n.language);

  const pay = async (jobs, name) => {
    const amount = money(jobs.reduce((sum, job) => sum + job.fee + job.travelFee, 0));
    const message = t('fees.payConfirm', { count: jobs.length, amount, name, date: new Date(`${paidAt}T00:00`).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }) });
    if (!(await confirm({ message, confirmLabel: t('fees.markPaid'), danger: false }))) return;
    setBusy(true);
    setActionError(null);
    try {
      const owed = await api.post('commissions/fees/paid', { arg: { assignmentIds: jobs.map((job) => job.assignmentId), paidAt } });
      await mutate('commissions/fees', owed, { revalidate: false });
      await mutate((key) => isAffectedKey(key) && key !== 'commissions/fees', undefined, { revalidate: true });
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-card bg-white p-6 shadow-sm admin-dark:bg-neutral-800">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold">{t('fees.title')}</h1>
          <p className={`text-sm ${muted}`}>{t('fees.help')}</p>
        </div>
        <div className="w-48">
          <Field id="fees-paid-at" label={t('fees.paidAt')}>
            <DateInput id="fees-paid-at" required max={today()} value={paidAt} onChange={(e) => setPaidAt(e.target.value || today())} className={inputClass} />
          </Field>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Figure label={t('fees.due')} value={data ? money(data.due) : '—'} hint={t('fees.dueHint')} Icon={HandCoins} />
        <Figure label={t('fees.open')} value={data ? money(data.open) : '—'} hint={t('fees.openHint')} Icon={Wallet} />
      </div>

      <ErrorMessage error={error || actionError} />
      {isLoading && !data ? (
        <Loader />
      ) : !data?.items.length ? (
        <p className={`rounded-card bg-white p-6 text-center text-sm shadow-sm admin-dark:bg-neutral-800 ${muted}`}>{t('fees.empty')}</p>
      ) : (
        data.items.map((person) => <PersonCard key={person.employee.id} person={person} busy={busy} onPay={pay} />)
      )}
    </div>
  );
}
