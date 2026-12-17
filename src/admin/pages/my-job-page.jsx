import { Link, useNavigate, useParams } from 'react-router-dom';
import useSWR from 'swr';
import { ArrowLeft, Building2, Check, Clock, HandCoins, MapPin, Package, Phone, User, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { ASSIGNMENT_TYPE_ICONS, URGENCY_CLASSES, daysUntil, deliveryUrgency, formatDate, formatLocation, formatMoney, formatPeriod } from '../commissions.js';
import { isPast, useRespond } from '../my-jobs.js';

const goldClass =
  'flex cursor-pointer items-center justify-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';
const secondaryClass =
  'flex cursor-pointer items-center justify-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-5 py-2 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-wait disabled:opacity-60';
const muted = 'text-neutral-500 admin-dark:text-neutral-400';
const card = 'rounded-card bg-white p-6 shadow-sm admin-dark:bg-neutral-800';

/** By when you deliver and how much, and what you get for it. */
function Terms({ job }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  if (!job.deliveryDue && !job.deliverables && job.fee === null) return null;
  const daysLeft = job.deliveryDue ? daysUntil(job.deliveryDue) : null;
  const urgency = job.deliveryDue ? deliveryUrgency(daysLeft, job.status) : 'done';

  return (
    <div className="mt-4 flex flex-col gap-2 border-t border-neutral-100 pt-4 text-sm admin-dark:border-neutral-700">
      {(job.deliveryDue || job.deliverables) && (
        <p className="flex flex-wrap items-center gap-2">
          <Package className="size-4 shrink-0" />
          {job.deliveryDue && <span className="font-medium">{t('commissions.deliverBy', { date: formatDate(job.deliveryDue, i18n.language) })}</span>}
          {job.deliverables && <span className={muted}>{t(`commissions.deliverableCount.${job.type}`, { count: job.deliverables })}</span>}
          {urgency !== 'done' && (
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${URGENCY_CLASSES[urgency]}`}>
              {t(`deliveries.daysLeft.${daysLeft < 0 ? 'late' : daysLeft === 0 ? 'today' : 'left'}`, { count: Math.abs(daysLeft) })}
            </span>
          )}
        </p>
      )}
      {job.fee !== null && (
        <p className="flex flex-wrap items-center gap-2">
          <HandCoins className="size-4 shrink-0" />
          <span className="font-medium">{t('myJobs.fee', { amount: formatMoney(job.fee, i18n.language) })}</span>
          <span className={muted}>{job.feePaidAt ? t('myJobs.feePaid', { date: formatDate(job.feePaidAt, i18n.language) }) : t('myJobs.feeOpen')}</span>
        </p>
      )}
    </div>
  );
}

/**
 * /opdrachten/:id: one of your jobs, all you need to know to do it, and
 * whether you're available while it waits for your answer.
 */
export default function MyJobPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { id } = useParams();
  const adminPath = useAdminPath();
  const navigate = useNavigate();
  const { data: job, error } = useSWR(`my-assignments/${id}`, api.getById);
  const { respond, busy, error: respondError } = useRespond();

  if (error) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <ErrorMessage error={error.response?.status === 404 ? t('myJobs.notYours') : error} />
        <Link to={adminPath('/opdrachten')} className={`self-start ${secondaryClass}`}>
          <ArrowLeft className="size-4" />
          {t('myJobs.title')}
        </Link>
      </div>
    );
  }
  if (!job) return <Loader />;

  const Icon = ASSIGNMENT_TYPE_ICONS[job.type];
  const place = formatLocation(job.location);
  const maps = job.location?.latitude
    ? `https://www.google.com/maps/search/?api=1&query=${job.location.latitude},${job.location.longitude}`
    : place && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

  const answer = async (accept) => {
    // Not available: off the job, back to the list
    if ((await respond(job, accept)) && !accept) navigate(adminPath('/opdrachten'));
  };

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className={`${card} flex flex-col gap-4`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <Icon className="size-6 shrink-0" aria-label={t(`commissions.assignmentTypes.${job.type}`)} role="img" />
              <span className="break-words">{job.title}</span>
            </h1>
            <p className={muted}>{job.commission.title}</p>
          </div>
          {job.response === 'pending' ? (
            <span className="flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800 admin-dark:bg-amber-500/15 admin-dark:text-amber-300">
              <Clock className="size-4" />
              {t('myJobs.waitingBadge')}
            </span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full bg-green-500/10 px-3 py-1 text-sm font-semibold text-green-700 admin-dark:text-green-400">
              <Check className="size-4" />
              {t('myJobs.acceptedBadge')}
            </span>
          )}
        </div>

        {job.response === 'pending' && (
          <div className="flex flex-col gap-3 rounded-item bg-neutral-50 p-4 admin-dark:bg-neutral-900/50">
            <p className="text-sm">{job.assignedBy ? t('myJobs.askedBy', { name: job.assignedBy }) : t('myJobs.asked')}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => answer(true)} disabled={busy !== null} className={goldClass}>
                <Check className="size-4" />
                {t('myJobs.accept')}
              </button>
              <button type="button" onClick={() => answer(false)} disabled={busy !== null} className={secondaryClass}>
                <X className="size-4" />
                {t('myJobs.decline')}
              </button>
            </div>
          </div>
        )}
        <ErrorMessage error={respondError} />
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className={card}>
          <h2 className="mb-3 font-bold">{t('myJobs.when')}</h2>
          <ul className="flex flex-col gap-2">
            {job.periods.map((period) => (
              <li key={period.id} className="font-medium">
                {formatPeriod(period, i18n.language)}
              </li>
            ))}
          </ul>
          <Terms job={job} />
          {job.description && <p className="mt-4 whitespace-pre-line text-sm">{job.description}</p>}
          {job.commission.description && <p className={`mt-3 whitespace-pre-line text-sm ${muted}`}>{job.commission.description}</p>}
        </section>

        <section className={`${card} flex flex-col gap-3 text-sm`}>
          <h2 className="font-bold">{t('myJobs.where')}</h2>
          {place ? (
            <a href={maps} target="_blank" rel="noreferrer" className="flex items-start gap-2 underline-offset-2 hover:underline">
              <MapPin className="mt-0.5 size-4 shrink-0" />
              {place}
            </a>
          ) : (
            <p className={muted}>{t('myJobs.noPlace')}</p>
          )}
          {job.location?.notes && <p className={`whitespace-pre-line ${muted}`}>{job.location.notes}</p>}
          <h2 className="mt-2 font-bold">{t('myJobs.client')}</h2>
          <p className="flex items-center gap-2">
            <Building2 className="size-4 shrink-0" />
            {job.client.name}
          </p>
          {job.client.contactName && (
            <p className="flex items-center gap-2">
              <User className="size-4 shrink-0" />
              {job.client.contactName}
            </p>
          )}
          {job.client.telephone && (
            <a href={`tel:${job.client.telephone.replace(/\s+/g, '')}`} className="flex items-center gap-2 underline-offset-2 hover:underline">
              <Phone className="size-4 shrink-0" />
              {job.client.telephone}
            </a>
          )}
        </section>
      </div>

      {/* Planned, not yet over: still possible to drop out */}
      {job.response === 'accepted' && !isPast(job) && (
        <button type="button" onClick={() => answer(false)} disabled={busy !== null} className={`self-start text-sm ${muted} cursor-pointer underline-offset-2 hover:underline`}>
          {t('myJobs.withdraw')}
        </button>
      )}
    </div>
  );
}
