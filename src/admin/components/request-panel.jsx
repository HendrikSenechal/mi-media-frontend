import { useEffect, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { Building2, CalendarDays, Inbox, Loader2, Mail, MapPin, Phone, Sparkles, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { ADMIN_NS } from '../i18n/index.js';
import { formatPeriod, requestedPeriods } from '../commissions.js';
import ErrorMessage from './error-message.jsx';

// "Lotte Peeters"
const requestName = (request) => [request.firstName, request.surname].filter(Boolean).join(' ');

/** The message, with the passages the agent read something from marked (hover: what). */
function Message({ text, sources }) {
  const { t } = useTranslation(ADMIN_NS);
  const parts = [];
  let from = 0;
  for (const { start, end, about } of sources) {
    parts.push(text.slice(from, start));
    parts.push(
      <mark key={start} title={t(`requests.sources.${about}`)} className="rounded-sm bg-gold-300/25 box-decoration-clone px-0.5 text-inherit">
        {text.slice(start, end)}
      </mark>,
    );
    from = end;
  }
  parts.push(text.slice(from));
  return <p className="border-t border-neutral-100 pt-4 text-sm leading-relaxed break-words whitespace-pre-line admin-dark:border-white/10">{parts}</p>;
}

const roundClass = 'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 admin-dark:text-neutral-400 admin-dark:hover:bg-white/10';
const lineClass = 'flex items-start gap-2';
const iconClass = 'mt-0.5 size-4 shrink-0 text-gold-300';
const linkClass = 'min-w-0 break-words underline-offset-2 hover:underline';

/**
 * What the client asked for, to look up while filling in a form: a round
 * button in the corner that opens a small panel with their message, days, place and
 * contact details. The page stays usable next to it, and it stays open until
 * it's closed (Esc too). With `onRead`, the AI agent can read the message to
 * fill in the form. Goes last on the page: it keeps the corner's room free.
 */
export default function RequestPanel({ id, onRead }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { data: request } = useSWR(`requests/${id}`, api.getById);
  const { mutate } = useSWRConfig();
  const [open, setOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      // Not when it closed something else, such as a dropdown
      if (event.key === 'Escape' && !event.defaultPrevented) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  if (!request) return null;

  const read = async () => {
    setReading(true);
    setError(null);
    try {
      await onRead(await api.post(`commissions/extract/request/${id}`, { arg: {} }));
      // Its marked passages
      await mutate(`requests/${id}`);
    } catch (err) {
      setError(err);
    } finally {
      setReading(false);
    }
  };

  const periods = requestedPeriods(request);
  const panelId = `request-panel-${id}`;
  return (
    <>
      <div aria-hidden className="h-10 shrink-0" />
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-30 flex flex-col items-end gap-3 sm:left-auto sm:right-8 sm:bottom-6 sm:w-96">
        {open && (
          <section
            id={panelId}
            aria-label={t('requests.requestOf', { name: requestName(request) })}
            className="pointer-events-auto flex max-h-[60dvh] w-full flex-col overflow-hidden rounded-card border border-neutral-200 bg-white shadow-2xl admin-dark:border-neutral-600 admin-dark:bg-neutral-800"
          >
            <div className="flex items-center gap-2 border-b border-neutral-100 py-3 pr-3 pl-5 admin-dark:border-white/10">
              <h2 className="min-w-0 flex-1 truncate font-bold">{t('requests.requestOf', { name: requestName(request) })}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={t('requests.close')} title={t('requests.close')} className={roundClass}>
                <X className="size-4" />
              </button>
            </div>
            <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
              {error && <ErrorMessage error={error} />}
              <ul className="flex flex-col gap-2 text-sm">
                {periods.map((period) => (
                  <li key={period.startAt} className={lineClass}>
                    <CalendarDays className={iconClass} />
                    <span>{formatPeriod(period, i18n.language)}</span>
                  </li>
                ))}
                {request.location && (
                  <li className={lineClass}>
                    <MapPin className={iconClass} />
                    <span className="min-w-0 break-words">{request.location}</span>
                  </li>
                )}
                {request.companyName && (
                  <li className={lineClass}>
                    <Building2 className={iconClass} />
                    <span className="min-w-0 break-words">{[request.companyName, request.vatNumber, request.billingAddress].filter(Boolean).join(' · ')}</span>
                  </li>
                )}
                <li className={lineClass}>
                  <Mail className={iconClass} />
                  <a href={`mailto:${request.email}`} className={linkClass}>{request.email}</a>
                </li>
                {request.phone && (
                  <li className={lineClass}>
                    <Phone className={iconClass} />
                    <a href={`tel:${request.phone.replace(/\s/g, '')}`} className={linkClass}>{request.phone}</a>
                  </li>
                )}
              </ul>
              <Message text={request.message} sources={request.sources} />
            </div>
            {onRead && (
              <div className="border-t border-neutral-100 px-5 py-3 admin-dark:border-white/10">
                <button
                  type="button"
                  onClick={read}
                  disabled={reading}
                  title={t('requests.readHint')}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-2 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70"
                >
                  {reading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                  {reading ? t('commissions.fromScreenshots.reading') : t('requests.read')}
                </button>
              </div>
            )}
          </section>
        )}

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-label={t('commissions.request')}
          title={t('commissions.request')}
          className="pointer-events-auto flex size-12 cursor-pointer items-center justify-center rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 text-(color:--admin-on-accent) shadow-lg transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400"
        >
          <Inbox className="size-5" />
        </button>
      </div>
    </>
  );
}
