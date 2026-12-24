import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { HandCoins, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Figure from '../components/figure.jsx';
import Loader from '../components/loader.jsx';
import { ListPager, PageSizeSelect } from '../components/pagination.jsx';
import { usePagedItems } from '../pagination.js';
import { useConfirm } from '../contexts/confirm.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { formatDay, formatMoney, today } from '../commissions.js';

const secondaryClass =
  'flex cursor-pointer items-center justify-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-wait disabled:opacity-60';
const muted = 'text-neutral-500 admin-dark:text-neutral-400';
const DUE = 'bg-amber-50 text-amber-700 admin-dark:bg-amber-950/40 admin-dark:text-amber-300';
const NOT_YET = 'bg-neutral-100 text-neutral-700 admin-dark:bg-white/10 admin-dark:text-neutral-200';

// Every cached view a fee shows up in
const isAffectedKey = (key) => typeof key === 'string' && key.startsWith('commissions');

const nameOf = ({ employee }) => `${employee.name} ${employee.lastname}`.trim();

/** Everyone with an open fee, as tabs of one card (?persoon=<id>); the count is amber when something is due. */
function PersonTabs({ people, busy, onPay }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const money = (amount) => formatMoney(amount, i18n.language);
  const [params, setParams] = useSearchParams();
  const person = people.find(({ employee }) => String(employee.id) === params.get('persoon')) ?? people[0];
  const choose = ({ employee }) => setParams({ persoon: String(employee.id) }, { replace: true });
  const { items: jobs, fitRef, ...pager } = usePagedItems(person.jobs, person.employee.id);
  // Paying changes the order: stay on this person
  const pay = (job) => {
    choose(person);
    onPay(job, nameOf(person));
  };

  return (
    <section className="rounded-card bg-white shadow-sm admin-dark:bg-neutral-800">
      <div className="flex flex-wrap items-center gap-x-4 border-b border-neutral-200 pr-5 pl-3 admin-dark:border-neutral-700">
        <div className="flex flex-1 flex-wrap gap-1 self-end pt-1" role="tablist" aria-label={t('fees.title')}>
          {people.map((each) => {
            const active = each === person;
            return (
              <button
                key={each.employee.id}
                id={`fees-tab-${each.employee.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="fees-panel"
                onClick={() => choose(each)}
                className={`-mb-px flex cursor-pointer flex-col items-start justify-center border-b-2 px-3 py-2 text-left text-sm font-semibold transition ${
                  active ? 'border-neutral-900 text-neutral-900 admin-dark:border-white admin-dark:text-white' : `border-transparent ${muted} hover:text-neutral-900 admin-dark:hover:text-white`
                }`}
              >
                <span className="flex items-center gap-2">
                  {nameOf(each)}
                  <span className={`rounded-full px-1.5 text-xs tabular-nums ${each.due > 0 ? DUE : NOT_YET}`}>{each.jobs.length}</span>
                </span>
                {active && <span className={`text-xs font-normal ${muted}`}>{t('fees.personTotals', { open: money(each.open), due: money(each.due) })}</span>}
              </button>
            );
          })}
        </div>
        <div className="py-2">
          <PageSizeSelect {...pager} />
        </div>
      </div>
      <div id="fees-panel" role="tabpanel" aria-labelledby={`fees-tab-${person.employee.id}`}>
        <JobRows jobs={jobs} listRef={fitRef} busy={busy} onPay={pay} />
        <ListPager {...pager} />
      </div>
    </section>
  );
}

/** Open fees, a job a row, paid one by one. */
function JobRows({ jobs, listRef, busy, onPay }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const money = (amount) => formatMoney(amount, i18n.language);

  return (
    <ul ref={listRef} className="divide-y divide-neutral-100 admin-dark:divide-white/5">
      {jobs.map((job) => (
        <li key={job.assignmentId} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
          <div className="min-w-0 flex-1 basis-full sm:basis-0">
            <Link to={adminPath(`/commissies/${job.commissionId}`)} className="block truncate font-medium underline-offset-2 hover:underline">
              {job.assignmentTitle} · {job.commissionTitle}
            </Link>
            <p className={`text-sm ${muted}`}>{job.lastEnd ? t('fees.lastDay', { date: formatDay(job.lastEnd, i18n.language) }) : t('myJobs.noDays')}</p>
          </div>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${job.due ? DUE : NOT_YET}`}>{job.due ? t('fees.due') : t('fees.notYet')}</span>
          <span className="ml-auto w-40 text-right whitespace-nowrap tabular-nums">
            <span className="block font-semibold">{money(job.fee + job.travelFee)}</span>
            {job.travelFee > 0 && job.fee > 0 && <span className={`block text-xs ${muted}`}>{t('fees.split', { fee: money(job.fee), travel: money(job.travelFee) })}</span>}
          </span>
          <button type="button" onClick={() => onPay(job)} disabled={busy} className={secondaryClass}>
            {t('fees.markPaid')}
          </button>
        </li>
      ))}
    </ul>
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
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const money = (amount) => formatMoney(amount, i18n.language);

  // Paid today; another day can be set on the job itself
  const pay = async (job, name) => {
    const paidAt = today();
    const amount = money(job.fee + job.travelFee);
    const message = t('fees.payConfirm', { amount, name, date: new Date(`${paidAt}T00:00`).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }) });
    if (!(await confirm({ message, confirmLabel: t('fees.markPaid'), danger: false }))) return;
    setBusy(true);
    setActionError(null);
    try {
      const owed = await api.post('commissions/fees/paid', { arg: { assignmentIds: [job.assignmentId], paidAt } });
      await mutate('commissions/fees', owed, { revalidate: false });
      await mutate((key) => isAffectedKey(key) && key !== 'commissions/fees', undefined, { revalidate: true });
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      {/* The totals next to the title on a wide screen, below it otherwise */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_13rem_13rem]">
        <section className="flex min-h-18 items-center rounded-card bg-white px-6 py-3 shadow-sm sm:col-span-2 lg:col-span-1 admin-dark:bg-neutral-800">
          <h1 className="text-2xl font-bold">{t('fees.title')}</h1>
        </section>
        <Figure slim label={t('fees.due')} value={data ? money(data.due) : '—'} tooltip={t('fees.dueHint')} Icon={HandCoins} />
        <Figure slim label={t('fees.open')} value={data ? money(data.open) : '—'} tooltip={t('fees.openHint')} Icon={Wallet} />
      </div>

      <ErrorMessage error={error || actionError} />
      {isLoading && !data ? (
        <Loader />
      ) : !data?.items.length ? (
        <p className={`rounded-card bg-white p-6 text-center text-sm shadow-sm admin-dark:bg-neutral-800 ${muted}`}>{t('fees.empty')}</p>
      ) : (
        <PersonTabs people={data.items} busy={busy} onPay={pay} />
      )}
    </div>
  );
}
