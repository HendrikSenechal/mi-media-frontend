import { lazy, Suspense, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { Building2, Inbox, MapPin, Pencil, Plus, Trash2, User, UserX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { ASSIGNMENT_TYPE_ICONS, formatLocation, formatMoney, formatPeriod, formatSpan, statusClass } from '../commissions.js';

// Leaflet only loads with this screen
const ClientMap = lazy(() => import('../components/client-map.jsx'));

const secondaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60';
const dangerClass = `${secondaryClass} hover:border-red-200 hover:bg-red-50! hover:text-red-600 admin-dark:hover:border-red-900 admin-dark:hover:bg-red-950/40! admin-dark:hover:text-red-400`;
const linkClass = 'text-gold-400 underline-offset-2 hover:underline admin-dark:text-gold-200';
const isAffectedKey = (key) => typeof key === 'string' && ['commissions', 'requests', 'clients'].some((prefix) => key.startsWith(prefix));

const hasPoint = (location) => location?.latitude !== null && location?.latitude !== undefined && location?.longitude !== null;

function Badge({ status, children }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(status)}`}>{children}</span>;
}

// An assignment's employee and price: violet and teal when set, amber while missing
const PILL_EMPLOYEE = 'bg-violet-50 text-violet-700 admin-dark:bg-violet-950/40 admin-dark:text-violet-300';
const PILL_PRICE = 'bg-teal-50 text-teal-700 admin-dark:bg-teal-950/40 admin-dark:text-teal-300';
// The kind of work: outlined, so it doesn't read as a status
const PILL_CATEGORY = 'border border-neutral-200 text-neutral-700 admin-dark:border-neutral-600 admin-dark:text-neutral-200';
const PILL_MISSING = 'bg-amber-50 text-amber-700 admin-dark:bg-amber-950/40 admin-dark:text-amber-300';

function Pill({ className, children }) {
  return <span className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}>{children}</span>;
}

function Row({ label, children }) {
  if (!children) return null;
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <dt className="text-sm text-neutral-500 admin-dark:text-neutral-400">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

// One assignment: what, who, status, price and its days
function AssignmentCard({ assignment, commission, onRemove, busy }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const TypeIcon = ASSIGNMENT_TYPE_ICONS[assignment.type];

  return (
    <article className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="flex min-w-0 items-center gap-2 text-lg font-bold">
              <TypeIcon className="size-5 shrink-0" aria-label={t(`commissions.assignmentTypes.${assignment.type}`)} role="img" />
              <span className="break-words">{assignment.title}</span>
            </h3>
            <Badge status={assignment.status}>{t(`commissions.assignmentStatuses.${assignment.status}`)}</Badge>
            {assignment.employee ? (
              <Pill className={PILL_EMPLOYEE}>
                <User className="size-3" />
                {`${assignment.employee.name} ${assignment.employee.lastname}`.trim()}
              </Pill>
            ) : (
              <Pill className={PILL_MISSING}>
                <UserX className="size-3" />
                {t('commissions.noEmployee')}
              </Pill>
            )}
            {assignment.amount !== null ? (
              <Pill className={PILL_PRICE}>{formatMoney(assignment.amount, i18n.language)}</Pill>
            ) : (
              <Pill className={PILL_MISSING}>{t('commissions.noPrice')}</Pill>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Link to={adminPath(`/commissies/${commission.id}/opdrachten/${assignment.id}/bewerken`)} className={secondaryClass}>
            <Pencil className="size-4" />
            {t('clients.edit')}
          </Link>
          <button type="button" onClick={() => onRemove(assignment)} disabled={busy} className={dangerClass} aria-label={t('commissions.deleteAssignment')}>
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>

      {assignment.description && <p className="mb-4 whitespace-pre-line text-sm">{assignment.description}</p>}

      <ul className="divide-y divide-neutral-100 admin-dark:divide-neutral-700">
        {assignment.periods.map((period) => (
          <li key={period.id} className="py-2.5 font-medium first:pt-0 last:pb-0">
            {formatPeriod(period, i18n.language)}
          </li>
        ))}
      </ul>
    </article>
  );
}

/** One commission: its details and assignments. */
export default function CommissionPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { id } = useParams();
  const adminPath = useAdminPath();
  const navigate = useNavigate();
  const { mutate } = useSWRConfig();
  const { data: commission, error } = useSWR(`commissions/${id}`, api.getById);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  if (error?.response?.status === 404) return <Navigate replace to={adminPath('/commissies')} />;
  if (error) return <div className="p-6"><ErrorMessage error={error} /></div>;
  if (!commission) return <Loader />;

  const run = async (action) => {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      await mutate(isAffectedKey, undefined, { revalidate: true });
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    if (!window.confirm(t('commissions.deleteConfirm', { title: commission.title }))) return;
    run(async () => {
      await api.deleteById('commissions', { arg: commission.id });
      navigate(adminPath('/commissies'), { replace: true });
    });
  };
  const removeAssignment = (assignment) => {
    if (!window.confirm(t('commissions.deleteAssignmentConfirm', { title: assignment.title }))) return;
    run(() => api.deleteById('commissions/assignments', { arg: assignment.id }));
  };

  const date = (value) => new Date(value).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-col gap-6 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold">
                <span className="break-words">{commission.title}</span>
                <Badge status={commission.status}>{t(`commissions.statuses.${commission.status}`)}</Badge>
                <Pill className={PILL_CATEGORY}>{t(`commissions.categories.${commission.category}`)}</Pill>
              </h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-500 admin-dark:text-neutral-400">
                <Link to={adminPath(`/klanten/${commission.client.id}`)} className={`flex items-center gap-1.5 ${linkClass}`}><Building2 className="size-3.5" />{commission.client.name}</Link>
                {commission.firstStart && <span>{formatSpan(commission.firstStart, commission.lastEnd, i18n.language)}</span>}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={adminPath(`/commissies/${commission.id}/opdrachten/nieuw`)} className={secondaryClass}>
              <Plus className="size-4" />
              {t('commissions.addAssignment')}
            </Link>
            <Link to={adminPath(`/commissies/${commission.id}/bewerken`)} className={secondaryClass}>
              <Pencil className="size-4" />
              {t('clients.edit')}
            </Link>
            <button type="button" onClick={remove} disabled={busy} className={dangerClass}>
              <Trash2 className="size-4" />
              {t('clients.delete')}
            </button>
          </div>
        </div>

        {/* The details beside the map of the place (when it has one) */}
        <div className={`grid gap-6 ${hasPoint(commission.location) ? 'lg:grid-cols-2' : ''}`}>
          <div className="min-w-0">
            <dl className="divide-y divide-neutral-100 admin-dark:divide-neutral-700">
              <Row label={t('commissions.fields.description')}>{commission.description && <span className="whitespace-pre-line">{commission.description}</span>}</Row>
              <Row label={t('commissions.fields.location')}>
                {commission.location && (
                  <span className="flex items-start gap-1.5"><MapPin className="mt-1 size-3.5 shrink-0 text-neutral-400" />{formatLocation(commission.location)}</span>
                )}
              </Row>
              <Row label={t('commissions.fields.totalAmount')}>{formatMoney(commission.totalAmount, i18n.language)}</Row>
              <Row label={t('commissions.fields.invoicedAt')}>{commission.invoicedAt ? date(commission.invoicedAt) : t('commissions.notInvoiced')}</Row>
              <Row label={t('commissions.request')}>
                {commission.requestId && (
                  <Link to={adminPath(`/aanvragen/${commission.requestId}`)} className={`inline-flex items-center gap-1.5 ${linkClass}`}>
                    <Inbox className="size-3.5" />
                    {t('commissions.viewRequest')}
                  </Link>
                )}
              </Row>
            </dl>
            {commission.createdBy && (
              <p className="mt-4 text-xs text-neutral-500 admin-dark:text-neutral-400">
                {t('clients.createdBy', { name: commission.createdBy.name, date: date(commission.createdAt.replace(' ', 'T') + 'Z') })}
              </p>
            )}
          </div>
          {hasPoint(commission.location) && (
            <Suspense fallback={<div className="h-64 animate-pulse rounded-item bg-neutral-100 admin-dark:bg-neutral-900 lg:h-full" />}>
              <ClientMap latitude={commission.location.latitude} longitude={commission.location.longitude} className="h-64 w-full overflow-hidden rounded-item lg:h-full lg:min-h-72" />
            </Suspense>
          )}
        </div>
      </section>

      <ErrorMessage error={actionError} />

      {commission.assignments.length ? (
        commission.assignments.map((assignment) => (
          <AssignmentCard key={assignment.id} assignment={assignment} commission={commission} onRemove={removeAssignment} busy={busy} />
        ))
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-neutral-300 admin-dark:border-neutral-600 p-8 text-center">
          <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">
            {commission.requestId ? t('commissions.noAssignmentsFromRequest') : t('commissions.noAssignments')}
          </p>
          <Link to={adminPath(`/commissies/${commission.id}/opdrachten/nieuw`)} className="flex items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400">
            <Plus className="size-4" />
            {t('commissions.addAssignment')}
          </Link>
        </div>
      )}
    </div>
  );
}
