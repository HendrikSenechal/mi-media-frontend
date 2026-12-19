import { useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { AlertTriangle, Building2, ChevronRight, Package, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ListPager } from '../components/pagination.jsx';
import { usePagedItems } from '../pagination.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { ASSIGNMENT_TYPE_ICONS, URGENCY_CLASSES, deliveryUrgency, formatDate, formatPeriod } from '../commissions.js';

const muted = 'text-neutral-500 admin-dark:text-neutral-400';
const card = 'overflow-hidden rounded-card bg-white shadow-sm admin-dark:bg-neutral-800';
// The days ahead to look at
const WINDOWS = [7, 14, 30];

function SectionTitle({ Icon, title, count }) {
  return (
    <h2 className="flex items-center gap-2 border-b border-neutral-100 px-5 py-3 text-sm font-semibold admin-dark:border-white/5">
      <Icon className={`size-4 ${muted}`} />
      {title}
      {count !== undefined && <span className={`font-normal ${muted}`}>({count})</span>}
    </h2>
  );
}

/** The deliveries still to make: late ones first, then by deadline. */
function Deliveries() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const [within, setWithin] = useState(7);
  const { data: items, error, isLoading } = useSWR(`commissions/deliveries?within=${within}`, api.getAll, { keepPreviousData: true });
  const { items: pageItems, ...pager } = usePagedItems(items, within);

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pr-5 admin-dark:border-white/5">
        <h2 className="flex items-center gap-2 px-5 py-3 text-sm font-semibold">
          <Package className={`size-4 ${muted}`} />
          {t('deliveries.title')}
          {items && <span className={`font-normal ${muted}`}>({items.length})</span>}
        </h2>
        <div className="flex rounded-full border border-neutral-200 p-0.5 admin-dark:border-neutral-700" role="radiogroup" aria-label={t('deliveries.window')}>
          {WINDOWS.map((days) => (
            <button
              key={days}
              type="button"
              role="radio"
              aria-checked={within === days}
              onClick={() => setWithin(days)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition ${
                within === days ? 'bg-neutral-900 text-white admin-dark:bg-white admin-dark:text-neutral-900' : 'text-neutral-600 hover:bg-neutral-100 admin-dark:text-neutral-300 admin-dark:hover:bg-white/10'
              }`}
            >
              {t('deliveries.days', { count: days })}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="p-5"><ErrorMessage error={error} /></div>}
      {isLoading && !items ? (
        <Loader />
      ) : !items?.length ? (
        <p className={`px-5 py-6 text-center text-sm ${muted}`}>{t('deliveries.empty', { count: within })}</p>
      ) : (
        <ul className="divide-y divide-neutral-100 admin-dark:divide-white/5">
          {pageItems.map((item) => {
            const Icon = ASSIGNMENT_TYPE_ICONS[item.type];
            const urgency = deliveryUrgency(item.daysLeft, item.status);
            return (
              <li key={item.assignmentId}>
                <Link to={adminPath(`/commissies/${item.commissionId}`)} className="flex items-center gap-3 px-5 py-3 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10">
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate font-semibold">{item.assignmentTitle} · {item.commissionTitle}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${URGENCY_CLASSES[urgency]}`}>
                        {t(`deliveries.daysLeft.${item.daysLeft < 0 ? 'late' : item.daysLeft === 0 ? 'today' : 'left'}`, { count: Math.abs(item.daysLeft) })}
                      </span>
                    </span>
                    <span className={`mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm ${muted}`}>
                      <span className="font-medium text-neutral-700 admin-dark:text-neutral-200">{t('commissions.deliverBy', { date: formatDate(item.deliveryDue, i18n.language) })}</span>
                      {item.deliverables && <span>{t(`commissions.deliverableCount.${item.type}`, { count: item.deliverables })}</span>}
                      <span className="flex items-center gap-1"><Building2 className="size-3.5" />{item.client.name}</span>
                      <span className="flex items-center gap-1">
                        <User className="size-3.5" />
                        {item.employee ? `${item.employee.name} ${item.employee.lastname}`.trim() : t('commissions.noEmployee')}
                      </span>
                      <span>{t(`commissions.assignmentStatuses.${item.status}`)}</span>
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-neutral-400" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <ListPager {...pager} />
    </section>
  );
}

/** Everyone booked twice at the same time, from today on. */
function DoubleBookings() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { data: items, error, isLoading } = useSWR('commissions/double-bookings', api.getAll);
  const { items: pageItems, ...pager } = usePagedItems(items);

  const side = (job) => (
    <Link to={adminPath(`/commissies/${job.commissionId}`)} className="block rounded-item px-3 py-2 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5">
      <span className="block truncate font-medium">{job.assignmentTitle} · {job.commissionTitle}</span>
      <span className={`block text-sm ${muted}`}>{formatPeriod(job, i18n.language)}</span>
    </Link>
  );

  return (
    <section className={card}>
      <SectionTitle Icon={AlertTriangle} title={t('doubleBookings.title')} count={items?.length} />
      {error && <div className="p-5"><ErrorMessage error={error} /></div>}
      {isLoading && !items ? (
        <Loader />
      ) : !items?.length ? (
        <p className={`px-5 py-6 text-center text-sm ${muted}`}>{t('doubleBookings.empty')}</p>
      ) : (
        <ul className="divide-y divide-neutral-100 admin-dark:divide-white/5">
          {pageItems.map((item) => (
            <li key={`${item.first.assignmentId}-${item.first.startAt}-${item.second.assignmentId}-${item.second.startAt}`} className="px-2 py-3">
              <p className="flex items-center gap-2 px-3 pb-1 text-sm font-semibold text-red-700 admin-dark:text-red-300">
                <AlertTriangle className="size-4" />
                {t('doubleBookings.person', { name: `${item.employee.name} ${item.employee.lastname}`.trim() })}
              </p>
              <div className="grid gap-1 sm:grid-cols-2">
                {side(item.first)}
                {side(item.second)}
              </div>
            </li>
          ))}
        </ul>
      )}
      <ListPager {...pager} />
    </section>
  );
}

/**
 * Opvolging: what needs attention in the planning. Deliveries that are late
 * or due soon, and people booked on two jobs at once.
 */
export default function FollowUpPage() {
  const { t } = useTranslation(ADMIN_NS);
  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="rounded-card bg-white p-6 shadow-sm admin-dark:bg-neutral-800">
        <h1 className="text-2xl font-bold">{t('followUp.title')}</h1>
        <p className={`text-sm ${muted}`}>{t('followUp.help')}</p>
      </section>
      <DoubleBookings />
      <Deliveries />
    </div>
  );
}
