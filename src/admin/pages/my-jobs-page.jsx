import { Link, useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import { CalendarCheck, CalendarDays, Check, Clock, MapPin, Package, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import PushNudge from '../components/push-nudge.jsx';
import { ListPager } from '../components/pagination.jsx';
import { usePagedItems } from '../pagination.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { ASSIGNMENT_TYPE_ICONS, formatDate, formatPeriod } from '../commissions.js';
import { isPast, useRespond } from '../my-jobs.js';

const goldClass =
  'flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';
const secondaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-wait disabled:opacity-60';
const muted = 'text-neutral-500 admin-dark:text-neutral-400';

/** One job: what, when and where; the answer buttons while it waits for one. */
function JobRow({ job, onRespond, busy }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const Icon = ASSIGNMENT_TYPE_ICONS[job.type];
  const first = job.periods[0];

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
      <Link to={adminPath(`/opdrachten/${job.id}`)} className="flex min-w-0 flex-1 items-start gap-3 rounded-item transition hover:opacity-80">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10">
          <Icon className="size-4" />
        </span>
        <span className="@container min-w-0 flex-1">
          <span className="block truncate font-semibold">
            {job.title} · {job.commission.title}
          </span>
          {/* When, where and the deadline: columns that line up over the rows, below each other on a phone */}
          <span className="mt-0.5 grid gap-x-6 gap-y-0.5 text-[15px] leading-5 text-neutral-700 @3xl:grid-cols-[minmax(24rem,1fr)_minmax(0,1fr)_minmax(14rem,1fr)] admin-dark:text-neutral-200">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="size-4 shrink-0 text-gold-300" />
              {first ? formatPeriod(first, i18n.language) : t('myJobs.noDays')}
              {job.periods.length > 1 && ` ${t('myJobs.moreDays', { count: job.periods.length - 1 })}`}
            </span>
            {job.location?.city && (
              <span className="flex min-w-0 items-center gap-1.5 @3xl:col-start-2">
                <MapPin className="size-4 shrink-0 text-gold-300" />
                <span className="truncate">{[job.location.name, job.location.city].filter(Boolean).join(', ')}</span>
              </span>
            )}
            {job.deliveryDue && job.status !== 'delivered' && job.status !== 'cancelled' && (
              <span className="flex items-center gap-1.5 @3xl:col-start-3">
                <Package className="size-4 shrink-0 text-gold-300" />
                {t('commissions.deliverBy', { date: formatDate(job.deliveryDue, i18n.language) })}
              </span>
            )}
          </span>
        </span>
      </Link>
      {job.response === 'pending' && (
        <div className="flex gap-2">
          <button type="button" onClick={() => onRespond(job, false)} disabled={busy} className={secondaryClass}>
            <X className="size-4" />
            {t('myJobs.decline')}
          </button>
          <button type="button" onClick={() => onRespond(job, true)} disabled={busy} className={goldClass}>
            <Check className="size-4" />
            {t('myJobs.accept')}
          </button>
        </div>
      )}
    </li>
  );
}

/** The rows of a list of jobs, a page at a time. */
function JobList({ jobs, ...props }) {
  const { items, ...pager } = usePagedItems(jobs);
  return (
    <>
      <ul className="divide-y divide-neutral-100 admin-dark:divide-white/5">
        {items.map((job) => (
          <JobRow key={job.id} job={job} {...props} />
        ))}
      </ul>
      <ListPager {...pager} />
    </>
  );
}

const cardClass = 'overflow-hidden rounded-card bg-white shadow-sm admin-dark:bg-neutral-800';

/** The jobs that wait for your answer: a card of their own, always in sight. */
function Waiting({ jobs, ...props }) {
  const { t } = useTranslation(ADMIN_NS);
  if (!jobs.length) return null;
  return (
    <section className={cardClass}>
      <h2 className="flex items-center gap-2 border-b border-neutral-100 px-5 py-3 text-sm font-semibold admin-dark:border-white/5">
        <Clock className={`size-4 ${muted}`} />
        {t('myJobs.waiting')}
        <span className={`font-normal ${muted}`}>({jobs.length})</span>
      </h2>
      <JobList jobs={jobs} {...props} />
    </section>
  );
}

const TABS = ['planned', 'past'];
const TAB_ICONS = { planned: CalendarCheck, past: Check };

/** What's planned and what's past, as tabs of one card (?tab=past). */
function JobTabs({ jobs }) {
  const { t } = useTranslation(ADMIN_NS);
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : TABS[0];
  return (
    <section className={cardClass}>
      <div className="flex flex-wrap gap-1 border-b border-neutral-200 px-3 pt-1 admin-dark:border-neutral-700" role="tablist" aria-label={t('myJobs.title')}>
        {TABS.map((value) => {
          const Icon = TAB_ICONS[value];
          return (
            <button
              key={value}
              id={`my-jobs-tab-${value}`}
              type="button"
              role="tab"
              aria-selected={tab === value}
              aria-controls="my-jobs-panel"
              onClick={() => setParams(value === TABS[0] ? {} : { tab: value }, { replace: true })}
              className={`-mb-px flex cursor-pointer items-center gap-2 border-b-2 px-3 py-2 text-sm font-semibold transition ${
                tab === value ? 'border-neutral-900 text-neutral-900 admin-dark:border-white admin-dark:text-white' : `border-transparent ${muted} hover:text-neutral-900 admin-dark:hover:text-white`
              }`}
            >
              <Icon className="size-4" />
              {t(`myJobs.${value}`)}
              <span className="rounded-full bg-neutral-100 px-1.5 text-xs tabular-nums admin-dark:bg-white/10">{jobs[value].length}</span>
            </button>
          );
        })}
      </div>
      <div id="my-jobs-panel" role="tabpanel" aria-labelledby={`my-jobs-tab-${tab}`}>
        {jobs[tab].length ? <JobList key={tab} jobs={jobs[tab]} /> : <p className={`p-6 text-center text-sm ${muted}`}>{t(`myJobs.none.${tab}`)}</p>}
      </div>
    </section>
  );
}

/**
 * Mijn opdrachten: the jobs you're on. The ones you're asked to do first,
 * to say whether you're available; then tabs with what's planned and past.
 */
export default function MyJobsPage() {
  const { t } = useTranslation(ADMIN_NS);
  const { data: jobs, error, isLoading } = useSWR('my-assignments', api.getAll);
  const { respond, busy, error: respondError } = useRespond();

  const waiting = jobs?.filter((job) => job.response === 'pending') ?? [];
  const planned = jobs?.filter((job) => job.response !== 'pending' && !isPast(job)) ?? [];
  const past = (jobs?.filter((job) => job.response !== 'pending' && isPast(job)) ?? []).reverse();

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex min-h-18 flex-col justify-center rounded-card bg-white px-6 py-3 shadow-sm admin-dark:bg-neutral-800">
        <h1 className="text-2xl font-bold">{t('myJobs.title')}</h1>
      </section>

      <PushNudge />
      <ErrorMessage error={error || respondError} />
      {isLoading && !jobs ? (
        <Loader />
      ) : !jobs?.length ? (
        <p className={`rounded-card bg-white p-6 text-center text-sm shadow-sm admin-dark:bg-neutral-800 ${muted}`}>{t('myJobs.empty')}</p>
      ) : (
        <>
          <Waiting jobs={waiting} onRespond={respond} busy={busy !== null} />
          <JobTabs jobs={{ planned, past }} />
        </>
      )}
    </div>
  );
}
