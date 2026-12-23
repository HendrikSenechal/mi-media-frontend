import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ListPager } from '../components/pagination.jsx';
import { usePagedItems } from '../pagination.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { formatPeriod } from '../commissions.js';

const muted = 'text-neutral-500 admin-dark:text-neutral-400';
const card = 'overflow-hidden rounded-card bg-white shadow-sm admin-dark:bg-neutral-800';

/** /opvolging/dubbele-boekingen: everyone booked twice at the same time, from today on. */
export default function DoubleBookingsPage() {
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
    <div className="flex flex-col gap-4 p-6">
      <section className="flex min-h-18 items-center rounded-card bg-white px-6 py-3 shadow-sm admin-dark:bg-neutral-800">
        <h1 className="text-2xl font-bold">{t('doubleBookings.title')}</h1>
      </section>
      <section className={card}>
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
    </div>
  );
}
