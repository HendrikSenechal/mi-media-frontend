import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { Briefcase, Building2, CalendarClock, Check, Link2, Link2Off, MessageSquare, RotateCcw, Search, Sparkles, Trash2, UserPlus, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { formatEventMoment, formatReceived, requestName } from '../requests.js';
import { useConfirm } from '../contexts/confirm.js';

const secondaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60';
const primaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:opacity-60';
const linkClass = 'text-gold-200 underline-offset-2 hover:underline';
// The small title above each area of the client card
const areaTitleClass = 'mb-3 flex items-center gap-1.5 text-sm font-semibold';

// Every cached list or view of requests and clients is out of date
const isRequestOrClientKey = (key) => typeof key === 'string' && (key.startsWith('requests') || key.startsWith('clients'));

function Row({ label, children }) {
  if (!children) return null;
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <dt className="text-sm text-neutral-500 admin-dark:text-neutral-400">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

// Link the request to an existing client: search, then pick
function ClientPicker({ onPick, busy }) {
  const { t } = useTranslation(ADMIN_NS);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: clients } = useSWR(query.length >= 2 ? `clients?status=all&search=${encodeURIComponent(query)}` : null, api.getAll);

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('requests.findClient')}
          aria-label={t('requests.findClient')}
          className="w-full rounded-full border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-1.5 pl-9 pr-3 text-sm outline-none transition focus:border-gold-300"
        />
      </div>
      {clients && (
        <ul className="mt-2 flex flex-col gap-1">
          {clients.length === 0 && <li className="px-1 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('clients.noneFound')}</li>}
          {clients.slice(0, 6).map((client) => (
            <li key={client.id}>
              <button
                type="button"
                onClick={() => onPick(client)}
                disabled={busy}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60"
              >
                <Link2 className="size-4 shrink-0 text-neutral-400" />
                <span className="truncate">{client.name}</span>
                {client.city && <span className="ml-auto shrink-0 text-xs text-neutral-500">{client.city}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// A client the request may belong to: the company with its VAT number or a
// private client with its email, linked with one click
function Suggestion({ client, onLink, busy }) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const TypeIcon = client.type === 'company' ? Building2 : UserRound;

  return (
    <li className="flex items-center gap-3 rounded-item border border-gold-200/40 bg-gold-200/5 p-3 admin-dark:bg-gold-200/10">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10">
        <TypeIcon className="size-4.5 text-neutral-500 admin-dark:text-neutral-300" />
      </span>
      <span className="min-w-0 flex-1">
        <Link to={adminPath(`/klanten/${client.id}`)} className="block truncate font-semibold hover:underline">
          {client.name}
        </Link>
        <span className="block text-xs text-neutral-500 admin-dark:text-neutral-400">
          {t(`requests.matchedBy.${client.matchedBy}`)}
          {client.city && ` · ${client.city}`}
        </span>
      </span>
      <button type="button" onClick={() => onLink(client)} disabled={busy} className={`${primaryClass} shrink-0`}>
        <Link2 className="size-4" />
        {t('requests.link')}
      </button>
    </li>
  );
}

/** One request from the website, its client (or a way to make or pick one). */
export default function RequestPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const { id } = useParams();
  const adminPath = useAdminPath();
  const navigate = useNavigate();
  const { mutate } = useSWRConfig();
  const { data: request, error } = useSWR(`requests/${id}`, api.getById);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  if (error?.response?.status === 404) return <Navigate replace to={adminPath('/aanvragen')} />;
  if (error) return <div className="p-6"><ErrorMessage error={error} /></div>;
  if (!request) return <Loader />;

  const run = async (action) => {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      await mutate(isRequestOrClientKey, undefined, { revalidate: true });
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };
  const update = (changes) => run(() => api.patch('requests', { arg: { id: request.id, ...changes } }));

  const remove = async () => {
    if (!(await confirm({ message: t('requests.deleteConfirm'), confirmLabel: t('common.delete') }))) return;
    run(async () => {
      await api.deleteById('requests', { arg: request.id });
      navigate(adminPath('/aanvragen'), { replace: true });
    });
  };

  const booking = request.type === 'booking';
  const Icon = booking ? CalendarClock : MessageSquare;
  const handled = request.status === 'handled';
  const converted = request.status === 'converted';

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex min-w-0 items-start gap-4">
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold">
              <span className="break-words">{requestName(request)}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${converted ? 'bg-neutral-100 text-neutral-700 admin-dark:bg-white/10 admin-dark:text-neutral-200' : handled ? 'bg-green-50 text-green-700 admin-dark:bg-green-950/40 admin-dark:text-green-400' : 'bg-amber-50 text-amber-700 admin-dark:bg-amber-950/40 admin-dark:text-amber-300'}`}>
                {t(`requests.statuses.${request.status}`)}
              </span>
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-neutral-500 admin-dark:text-neutral-400">
              <Icon className="size-3.5" />
              {t(`requests.types.${request.type}`)} · {t('requests.received', { date: formatReceived(request.createdAt, i18n.language) })}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!converted && (
            <button type="button" onClick={() => update({ status: handled ? 'new' : 'handled' })} disabled={busy} className={handled ? secondaryClass : primaryClass}>
              {handled ? <RotateCcw className="size-4" /> : <Check className="size-4" />}
              {handled ? t('requests.markNew') : t('requests.markHandled')}
            </button>
          )}
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className={`${secondaryClass} hover:border-red-200 hover:bg-red-50! hover:text-red-600 admin-dark:hover:border-red-900 admin-dark:hover:bg-red-950/40! admin-dark:hover:text-red-400`}
          >
            <Trash2 className="size-4" />
            {t('clients.delete')}
          </button>
        </div>
      </div>

      <ErrorMessage error={actionError} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-4">
          <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
            <h2 className="mb-3 text-lg font-bold">{t('requests.message')}</h2>
            <p className="whitespace-pre-line">{request.message}</p>
          </section>

          <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
            <h2 className="mb-2 text-lg font-bold">{t('requests.contact')}</h2>
            <dl className="divide-y divide-neutral-100 admin-dark:divide-neutral-700">
              <Row label={t('clients.fields.email')}><a href={`mailto:${request.email}`} className={linkClass}>{request.email}</a></Row>
              <Row label={t('clients.fields.telephone')}>{request.phone && <a href={`tel:${request.phone.replace(/\s/g, '')}`} className={linkClass}>{request.phone}</a>}</Row>
              <Row label={t('requests.company')}>{request.companyName}</Row>
              <Row label={t('requests.vat')}>{request.vatNumber}</Row>
              <Row label={t('requests.billingAddress')}>{request.billingAddress}</Row>
              <Row label={t('requests.location')}>{request.location}</Row>
              <Row label={t('requests.days')}>
                {request.eventDays.length > 0 && (
                  <ul className="flex flex-col gap-1">
                    {request.eventDays.map((day, i) => (
                      <li key={i}>
                        {formatEventMoment(day.start, i18n.language)}
                        {day.end && ` – ${formatEventMoment(day.end, i18n.language)}`}
                      </li>
                    ))}
                  </ul>
                )}
              </Row>
              <Row label={t('requests.page')}>{request.page && `${request.page}${request.language ? ` (${request.language.toUpperCase()})` : ''}`}</Row>
            </dl>
          </section>
        </div>

        <div className="flex flex-col gap-4 self-start">
          {/* Without a match the button follows the title as closely as an area's title its content */}
          <section className={`flex flex-col ${request.client || request.suggestions.length > 0 ? 'gap-4' : 'gap-3'} rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm`}>
            <h2 className="text-lg font-bold">{t('requests.client')}</h2>
            {request.client ? (
              <>
                <Link
                  to={adminPath(`/klanten/${request.client.id}`)}
                  className="flex items-center gap-3 rounded-item border border-neutral-200 admin-dark:border-neutral-700 p-4 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10">
                    <Building2 className="size-4.5 text-neutral-500 admin-dark:text-neutral-300" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{request.client.name}</span>
                    <span className="block text-xs text-neutral-500 admin-dark:text-neutral-400">{t(`requests.linkedBy.${request.linkedBy ?? 'manual'}`)}</span>
                  </span>
                </Link>
                {!converted && (
                  <button type="button" onClick={() => update({ clientId: null })} disabled={busy} className={`${secondaryClass} self-start`}>
                    <Link2Off className="size-4" />
                    {t('requests.unlink')}
                  </button>
                )}
              </>
            ) : (
              // Areas, evenly apart: a suggested client (when one matches), a new
              // one, or a search
              <div className="flex flex-col divide-y divide-neutral-100 admin-dark:divide-neutral-700 *:py-5 *:first:pt-0 *:last:pb-0">
                {request.suggestions.length > 0 && (
                  <div>
                    <p className={areaTitleClass}>
                      <Sparkles className="size-4 text-gold-200" />
                      {t('requests.suggested', { count: request.suggestions.length })}
                    </p>
                    <ul className="flex flex-col gap-2">
                      {request.suggestions.map((client) => (
                        <Suggestion key={client.id} client={client} busy={busy} onLink={(picked) => update({ clientId: picked.id })} />
                      ))}
                    </ul>
                  </div>
                )}
                <div>
                  {request.suggestions.length > 0 && <p className={areaTitleClass}>{t('requests.newClient')}</p>}
                  <Link to={`${adminPath('/klanten/nieuw')}?aanvraag=${request.id}`} className={`${request.suggestions.length > 0 ? secondaryClass : primaryClass} w-fit`}>
                    <UserPlus className="size-4" />
                    {t('requests.createClient')}
                  </Link>
                </div>
                <div>
                  <p className={areaTitleClass}>{t('requests.linkExisting')}</p>
                  <ClientPicker busy={busy} onPick={(client) => update({ clientId: client.id })} />
                </div>
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
            <h2 className="text-lg font-bold">{t('commissions.commission')}</h2>
            {request.commission ? (
              <Link
                to={adminPath(`/commissies/${request.commission.id}`)}
                className="flex items-center gap-3 rounded-item border border-neutral-200 admin-dark:border-neutral-700 p-4 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10">
                  <Briefcase className="size-4.5 text-neutral-500 admin-dark:text-neutral-300" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{request.commission.title}</span>
                  <span className="block text-xs text-neutral-500 admin-dark:text-neutral-400">{t('requests.convertedTo')}</span>
                </span>
              </Link>
            ) : request.client ? (
              <>
                <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('requests.convertHint')}</p>
                <Link to={`${adminPath('/commissies/nieuw')}?aanvraag=${request.id}`} className={`${primaryClass} self-start`}>
                  <Briefcase className="size-4" />
                  {t('requests.convert')}
                </Link>
              </>
            ) : (
              <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('requests.convertNeedsClient')}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
