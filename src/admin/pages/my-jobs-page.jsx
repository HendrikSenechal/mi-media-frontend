import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { CalendarCheck, Check, Clock, MapPin, Package, X } from 'lucide-react';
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
        <span className="min-w-0">
          <span className="block truncate font-semibold">
            {job.title} · {job.commission.title}
          </span>
          <span className={`block text-sm ${muted}`}>
            {first ? formatPeriod(first, i18n.language) : t('myJobs.noDays')}
            {job.periods.length > 1 && ` ${t('myJobs.moreDays', { count: job.periods.length - 1 })}`}
          </span>
          {job.deliveryDue && job.status !== 'delivered' && job.status !== 'cancelled' && (
            <span className={`flex items-center gap-1 text-xs ${muted}`}>
              <Package className="size-3" />
              {t('commissions.deliverBy', { date: formatDate(job.deliveryDue, i18n.language) })}
            </span>
          )}
          {job.location?.city && (
            <span className={`flex items-center gap-1 text-xs ${muted}`}>
              <MapPin className="size-3" />
              {[job.location.name, job.location.city].filter(Boolean).join(', ')}
            </span>
          )}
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

function Group({ title, Icon, jobs, ...props }) {
  const { items, ...pager } = usePagedItems(jobs);
  if (!jobs.length) return null;
  return (
    <section className="overflow-hidden rounded-card bg-white shadow-sm admin-dark:bg-neutral-800">
      <h2 className="flex items-center gap-2 border-b border-neutral-100 px-5 py-3 text-sm font-semibold admin-dark:border-white/5">
        <Icon className="size-4 text-neutral-500 admin-dark:text-neutral-400" />
        {title}
        <span className={`font-normal ${muted}`}>({jobs.length})</span>
      </h2>
      <ul className="divide-y divide-neutral-100 admin-dark:divide-white/5">
        {items.map((job) => (
          <JobRow key={job.id} job={job} {...props} />
        ))}
      </ul>
      <ListPager {...pager} />
    </section>
  );
}

/**
 * Mijn opdrachten: the jobs you're on. The ones you're asked to do first,
 * to say whether you're available; then what's planned, and what's past.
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
      <section className="rounded-card bg-white p-6 shadow-sm admin-dark:bg-neutral-800">
        <h1 className="text-2xl font-bold">{t('myJobs.title')}</h1>
        <p className={`text-sm ${muted}`}>{t('myJobs.subtitle')}</p>
      </section>

      <PushNudge />
      <ErrorMessage error={error || respondError} />
      {isLoading && !jobs ? (
        <Loader />
      ) : !jobs?.length ? (
        <p className={`rounded-card bg-white p-6 text-center text-sm shadow-sm admin-dark:bg-neutral-800 ${muted}`}>{t('myJobs.empty')}</p>
      ) : (
        <>
          <Group title={t('myJobs.waiting')} Icon={Clock} jobs={waiting} onRespond={respond} busy={busy !== null} />
          <Group title={t('myJobs.planned')} Icon={CalendarCheck} jobs={planned} />
          <Group title={t('myJobs.past')} Icon={Check} jobs={past} />
        </>
      )}
    </div>
  );
}
