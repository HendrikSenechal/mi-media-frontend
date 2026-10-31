import { lazy, Suspense, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { ArrowLeft, Building2, CalendarDays, FileText, Inbox, MapPin, Pencil, Plus, Repeat, Trash2, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { formatLocation, formatMoney, formatPeriod, formatSpan, statusClass } from '../commissions.js';

// Leaflet only loads with this screen
const ClientMap = lazy(() => import('../components/client-map.jsx'));

const secondaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60';
const dangerClass = `${secondaryClass} hover:border-red-200 hover:bg-red-50! hover:text-red-600 admin-dark:hover:border-red-900 admin-dark:hover:bg-red-950/40! admin-dark:hover:text-red-400`;
const linkClass = 'text-gold-400 underline-offset-2 hover:underline admin-dark:text-gold-200';
const isAffectedKey = (key) => typeof key === 'string' && ['commissions', 'requests', 'clients'].some((prefix) => key.startsWith(prefix));

function Badge({ status, children }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(status)}`}>{children}</span>;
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

// One assignment: status, price, location (with map) and its days with crew
function AssignmentCard({ assignment, commission, onRemove, busy }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const location = assignment.location;
  const hasMap = location?.latitude !== null && location?.latitude !== undefined && location?.longitude !== null;
  const price = assignment.amount ?? (commission.type === 'contract' ? commission.rateAmount : null);

  return (
    <article className={`rounded-2xl bg-white admin-dark:bg-neutral-800 p-6 shadow-sm ${assignment.isActive ? '' : 'opacity-60'}`}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-center gap-2 text-lg font-bold">
            <span className="break-words">{assignment.title}</span>
            <Badge status={assignment.status}>{t(`commissions.assignmentStatuses.${assignment.status}`)}</Badge>
            {!assignment.isActive && <Badge status="draft">{t('clients.inactive')}</Badge>}
          </h3>
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-neutral-500 admin-dark:text-neutral-400">
            {price !== null && <span>{formatMoney(price, i18n.language)}{assignment.amount === null && ` (${t('commissions.rate')})`}</span>}
            {commission.type === 'contract' && (
              <span>{assignment.invoicedAt ? t('commissions.invoicedOn', { date: new Date(assignment.invoicedAt).toLocaleDateString(i18n.language) }) : t('commissions.notInvoiced')}</span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to={adminPath(`/commissies/${commission.id}/opdrachten/${assignment.id}/bewerken`)} className={secondaryClass}>
            <Pencil className="size-4" />
            {t('clients.edit')}
          </Link>
          {commission.assignments.length > 1 && (
            <button type="button" onClick={() => onRemove(assignment)} disabled={busy} className={dangerClass} aria-label={t('commissions.deleteAssignment')}>
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      </div>

      {assignment.description && <p className="mb-4 whitespace-pre-line text-sm">{assignment.description}</p>}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><CalendarDays className="size-4" />{t('commissions.fields.periods')}</p>
          <ul className="flex flex-col gap-2">
            {assignment.periods.map((period) => (
              <li key={period.id} className="rounded-xl border border-neutral-100 admin-dark:border-neutral-700 px-4 py-3">
                <p className="font-medium">{formatPeriod(period, i18n.language)}</p>
                {period.label && <p className="text-sm text-neutral-600 admin-dark:text-neutral-300">{period.label}</p>}
                {period.location && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-neutral-500 admin-dark:text-neutral-400"><MapPin className="size-3" />{formatLocation(period.location)}</p>
                )}
                <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-neutral-500 admin-dark:text-neutral-400">
                  <Users className="size-3" />
                  {period.crew.length
                    ? period.crew.map((member) => `${member.name} ${member.lastname} (${t(`commissions.roles.${member.role}`)})`).join(', ')
                    : <span className="text-amber-600 admin-dark:text-amber-400">{t('commissions.noCrew')}</span>}
                </p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><MapPin className="size-4" />{t('commissions.fields.location')}</p>
          {location ? (
            <>
              <p className="mb-2 text-sm">{formatLocation(location)}</p>
              {location.notes && <p className="mb-2 whitespace-pre-line text-xs text-neutral-500 admin-dark:text-neutral-400">{location.notes}</p>}
              {hasMap && (
                <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-neutral-100 admin-dark:bg-neutral-900" />}>
                  <ClientMap latitude={location.latitude} longitude={location.longitude} className="h-48 w-full overflow-hidden rounded-xl" />
                </Suspense>
              )}
            </>
          ) : (
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('commissions.noLocation')}</p>
          )}
        </div>
      </div>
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

  const contract = commission.type === 'contract';
  const TypeIcon = contract ? Repeat : FileText;
  const date = (value) => new Date(value).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex min-w-0 items-start gap-4">
          <Link to={adminPath('/commissies')} aria-label={t('clients.back')} className="mt-1 rounded-full p-1.5 text-neutral-500 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold">
              <span className="break-words">{commission.title}</span>
              <Badge status={commission.status}>{t(`commissions.statuses.${commission.status}`)}</Badge>
              {!commission.isActive && <Badge status="draft">{t('clients.inactive')}</Badge>}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-500 admin-dark:text-neutral-400">
              <span className="flex items-center gap-1.5"><TypeIcon className="size-3.5" />{t(`commissions.types.${commission.type}`)} · {t(`commissions.categories.${commission.category}`)}</span>
              <Link to={adminPath(`/klanten/${commission.client.id}`)} className={`flex items-center gap-1.5 ${linkClass}`}><Building2 className="size-3.5" />{commission.client.name}</Link>
              {commission.firstStart && <span>{formatSpan(commission.firstStart, commission.lastEnd, i18n.language)}</span>}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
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

      <ErrorMessage error={actionError} />

      <section className="rounded-2xl bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <h2 className="mb-2 text-lg font-bold">{t('clients.details')}</h2>
        <dl className="divide-y divide-neutral-100 admin-dark:divide-neutral-700">
          <Row label={t('commissions.fields.description')}>{commission.description && <span className="whitespace-pre-line">{commission.description}</span>}</Row>
          {contract ? (
            <>
              <Row label={t('commissions.fields.rateAmount')}>{commission.rateAmount !== null && formatMoney(commission.rateAmount, i18n.language)}</Row>
              <Row label={t('commissions.runs')}>
                {(commission.startsOn || commission.endsOn) && `${commission.startsOn ? date(commission.startsOn) : '…'} – ${commission.endsOn ? date(commission.endsOn) : '…'}`}
              </Row>
            </>
          ) : (
            <>
              <Row label={t('commissions.fields.quoteAmount')}>{commission.quoteAmount !== null && formatMoney(commission.quoteAmount, i18n.language)}</Row>
              <Row label={t('commissions.fields.invoicedAt')}>{commission.invoicedAt ? date(commission.invoicedAt) : t('commissions.notInvoiced')}</Row>
            </>
          )}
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
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{t('commissions.assignments')} <span className="text-sm font-normal text-neutral-500">{commission.assignments.length}</span></h2>
        <Link to={adminPath(`/commissies/${commission.id}/opdrachten/nieuw`)} className={secondaryClass}>
          <Plus className="size-4" />
          {t('commissions.addAssignment')}
        </Link>
      </div>
      {commission.assignments.map((assignment) => (
        <AssignmentCard key={assignment.id} assignment={assignment} commission={commission} onRemove={removeAssignment} busy={busy} />
      ))}
    </div>
  );
}
