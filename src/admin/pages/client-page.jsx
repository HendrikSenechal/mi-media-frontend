import { lazy, Suspense, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { Briefcase, Building2, CalendarClock, ChevronRight, CircleCheck, CircleOff, MapPin, MessageSquare, Navigation, Pencil, Plus, Trash2, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ClientPhotoEditor } from '../components/client-photo.jsx';
import ClientFormLink from '../components/form-link.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { displayWebsite, formatAddress, formatEnterpriseNumber, formatTelephone, routeUrl } from '../clients.js';
import { formatReceived, requestName } from '../requests.js';
import { formatMoney, formatSpan, statusClass } from '../commissions.js';
import { useConfirm } from '../contexts/confirm.js';
import { dangerClass } from '../buttons.js';
import Pagination from '../components/pagination.jsx';
import { usePage } from '../pagination.js';

// Leaflet only loads with this screen
const ClientMap = lazy(() => import('../components/client-map.jsx'));

const secondaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60';
const linkClass = 'text-gold-200 underline-offset-2 hover:underline';

// The client's commissions, newest first
function ClientCommissions({ clientId }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { page, setPage, pageSize, onTotal } = usePage(clientId);
  const { data, error } = useSWR(`commissions?clientId=${clientId}&page=${page}&limit=${pageSize}`, api.getPage, {
    keepPreviousData: true,
    onSuccess: (result) => onTotal(result.total),
  });
  const commissions = data?.items;

  return (
    <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">
          {t('commissions.title')}
          {data?.total > 0 && <span className="ml-2 text-sm font-normal text-neutral-500 admin-dark:text-neutral-400">{data.total}</span>}
        </h2>
        <Link to={`${adminPath('/commissies/nieuw')}?klant=${clientId}`} className="flex items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
          <Plus className="size-4" />
          {t('commissions.add')}
        </Link>
      </div>
      <ErrorMessage error={error} />
      {!commissions && !error && <Loader />}
      {commissions?.length === 0 && <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('commissions.noneForClient')}</p>}
      {commissions?.length > 0 && (
        <ul className="flex flex-col gap-1">
          {commissions.map((commission) => {
            const amount = commission.totalAmount || null;
            return (
              <li key={commission.id}>
                <Link to={adminPath(`/commissies/${commission.id}`)} className="flex items-center gap-3 rounded-item p-3 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5">
                  <Briefcase className="size-4 shrink-0 text-neutral-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{commission.title}</p>
                    <p className="truncate text-sm text-neutral-500 admin-dark:text-neutral-400">
                      {[formatSpan(commission.firstStart, commission.lastEnd, i18n.language), amount !== null && formatMoney(amount, i18n.language)].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(commission.status)}`}>{t(`commissions.statuses.${commission.status}`)}</span>
                  <ChevronRight className="size-4 shrink-0 text-neutral-400" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {data?.total > pageSize && (
        <div className="mt-3">
          <Pagination page={page} total={data.total} setPage={setPage} pageSize={pageSize} />
        </div>
      )}
    </section>
  );
}

// The client's requests from the website, newest first
function ClientRequests({ clientId }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { page, setPage, pageSize, onTotal } = usePage(clientId);
  const { data, error } = useSWR(`requests?clientId=${clientId}&status=all&page=${page}&limit=${pageSize}`, api.getPage, {
    keepPreviousData: true,
    onSuccess: (result) => onTotal(result.total),
  });
  const requests = data?.items;

  return (
    <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <h2 className="mb-3 text-lg font-bold">
        {t('requests.title')}
        {data?.total > 0 && <span className="ml-2 text-sm font-normal text-neutral-500 admin-dark:text-neutral-400">{data.total}</span>}
      </h2>
      <ErrorMessage error={error} />
      {!requests && !error && <Loader />}
      {requests?.length === 0 && <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('requests.noneForClient')}</p>}
      {requests?.length > 0 && (
        <ul className="flex flex-col gap-1">
          {requests.map((request) => {
            const Icon = request.type === 'booking' ? CalendarClock : MessageSquare;
            return (
              <li key={request.id}>
                <Link to={adminPath(`/aanvragen/${request.id}`)} className="flex items-center gap-3 rounded-item p-3 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5">
                  <Icon className="size-4 shrink-0 text-neutral-400" />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
                      {formatReceived(request.createdAt, i18n.language)}
                      <span className="font-normal text-neutral-500 admin-dark:text-neutral-400">· {requestName(request)}</span>
                    </p>
                    <p className="truncate text-sm text-neutral-500 admin-dark:text-neutral-400">{request.message}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${request.status === 'handled' ? 'bg-green-50 text-green-700 admin-dark:bg-green-950/40 admin-dark:text-green-400' : 'bg-amber-50 text-amber-700 admin-dark:bg-amber-950/40 admin-dark:text-amber-300'}`}>
                    {t(`requests.statuses.${request.status}`)}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-neutral-400" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {data?.total > pageSize && (
        <div className="mt-3">
          <Pagination page={page} total={data.total} setPage={setPage} pageSize={pageSize} />
        </div>
      )}
    </section>
  );
}

function Row({ label, children }) {
  if (!children) return null;
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-[10rem_minmax(0,1fr)]">
      <dt className="text-sm text-neutral-500 admin-dark:text-neutral-400">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

/** One client, read-only, with a map of its location. */
export default function ClientPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const { id } = useParams();
  const adminPath = useAdminPath();
  const navigate = useNavigate();
  const { mutate } = useSWRConfig();
  const { data: client, error } = useSWR(`clients/${id}`, api.getById);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [switching, setSwitching] = useState(false);
  const [photoError, setPhotoError] = useState(null);

  if (error?.response?.status === 404) return <Navigate replace to={adminPath('/klanten')} />;
  if (error) return <div className="p-6"><ErrorMessage error={error} /></div>;
  if (!client) return <Loader />;

  const company = client.type === 'company';
  const Icon = company ? Building2 : User;
  const address = formatAddress(client);
  const hasLocation = client.latitude !== null && client.longitude !== null;
  const date = (value) => new Date(value.replace(' ', 'T') + 'Z').toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' });

  const remove = async () => {
    if (!(await confirm({ message: t('clients.deleteConfirm', { name: client.name }), confirmLabel: t('common.delete') }))) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteById('clients', { arg: client.id });
      // Every list of clients is out of date now
      await mutate((key) => typeof key === 'string' && key.startsWith('clients'), undefined, { revalidate: true });
      navigate(adminPath('/klanten'), { replace: true });
    } catch (err) {
      setDeleteError(err);
      setDeleting(false);
    }
  };

  // Active or not: an inactive client stays, but out of the active lists
  const toggleActive = async () => {
    setSwitching(true);
    setDeleteError(null);
    try {
      const updated = await api.patch('clients', { arg: { id: client.id, isActive: !client.isActive } });
      await mutate(`clients/${client.id}`, updated, { revalidate: false });
      await mutate((key) => typeof key === 'string' && key.startsWith('clients?'), undefined, { revalidate: true });
    } catch (err) {
      setDeleteError(err);
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex min-w-0 items-center gap-4">
          <ClientPhotoEditor client={client} onError={setPhotoError} />
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold">
              <span className="break-words">{client.name}</span>
              {!client.isActive && <span className="rounded-full bg-neutral-100 admin-dark:bg-white/10 px-2.5 py-0.5 text-xs font-medium">{t('clients.inactive')}</span>}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-neutral-500 admin-dark:text-neutral-400">
              <Icon className="size-3.5" />
              {t(`clients.types.${client.type}`)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={adminPath(`/klanten/${client.id}/bewerken`)} className={secondaryClass}>
            <Pencil className="size-4" />
            {t('clients.edit')}
          </Link>
          <button type="button" onClick={toggleActive} disabled={switching} className={secondaryClass}>
            {client.isActive ? <CircleOff className="size-4" /> : <CircleCheck className="size-4" />}
            {client.isActive ? t('clients.deactivate') : t('clients.activate')}
          </button>
          <button type="button" onClick={remove} disabled={deleting} className={`${secondaryClass} ${dangerClass}`}>
            <Trash2 className="size-4" />
            {t('clients.delete')}
          </button>
        </div>
      </div>

      <ErrorMessage error={deleteError} />
      <ErrorMessage error={photoError} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
          <h2 className="mb-2 text-lg font-bold">{t('clients.details')}</h2>
          <dl className="divide-y divide-neutral-100 admin-dark:divide-neutral-700">
            {company && <Row label={t('clients.fields.contactName')}>{client.contactName}</Row>}
            <Row label={t('clients.fields.email')}>{client.email && <a href={`mailto:${client.email}`} className={linkClass}>{client.email}</a>}</Row>
            <Row label={t('clients.fields.telephone')}>{client.telephone && <a href={`tel:${client.telephone}`} className={linkClass}>{formatTelephone(client.telephone)}</a>}</Row>
            <Row label={t('clients.fields.address')}>{address}</Row>
            {company && (
              <Row label={t('clients.fields.website')}>
                {client.website && <a href={client.website} target="_blank" rel="noopener noreferrer" className={linkClass}>{displayWebsite(client.website)}</a>}
              </Row>
            )}
            {company && <Row label={t('clients.fields.enterpriseNumber')}>{client.enterpriseNumber && formatEnterpriseNumber(client.enterpriseNumber)}</Row>}
            <Row label={t('clients.fields.notes')}>{client.notes && <span className="whitespace-pre-line">{client.notes}</span>}</Row>
          </dl>
          <p className="mt-4 text-xs text-neutral-500 admin-dark:text-neutral-400">
            {client.createdBy
              ? t('clients.createdBy', { name: `${client.createdBy.name} ${client.createdBy.lastname}`, date: date(client.createdAt) })
              : t('clients.createdOn', { date: date(client.createdAt) })}
            {client.updatedAt !== client.createdAt && ` · ${t('clients.updatedOn', { date: date(client.updatedAt) })}`}
          </p>
        </section>

        <section className="flex flex-col rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{t('clients.location')}</h2>
            {address && (
              <a href={routeUrl(client)} target="_blank" rel="noopener noreferrer" className={secondaryClass}>
                <Navigation className="size-4" />
                {t('clients.route')}
              </a>
            )}
          </div>
          {hasLocation ? (
            <Suspense fallback={<div className="h-80 animate-pulse rounded-item bg-neutral-100 admin-dark:bg-neutral-900" />}>
              <ClientMap latitude={client.latitude} longitude={client.longitude} className="h-80 w-full overflow-hidden rounded-item" />
            </Suspense>
          ) : (
            <div className="flex h-80 flex-col items-center justify-center gap-2 rounded-item bg-neutral-50 admin-dark:bg-neutral-900 p-6 text-center text-sm text-neutral-500 admin-dark:text-neutral-400">
              <MapPin className="size-5" />
              {t('clients.noLocation')}
            </div>
          )}
        </section>
      </div>

      <ClientFormLink clientId={client.id} inactive={!client.isActive} />
      {/* Side by side on large screens, like the details and location above */}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ClientCommissions clientId={client.id} />
        <ClientRequests clientId={client.id} />
      </div>
    </div>
  );
}
