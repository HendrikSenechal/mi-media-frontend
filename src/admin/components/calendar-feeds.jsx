import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import useSWR from 'swr';
import { CalendarPlus, Check, Copy, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from './error-message.jsx';
import { useConfirm } from '../contexts/confirm.js';
import { ADMIN_NS } from '../i18n/index.js';

const secondaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-wait disabled:opacity-60';
const goldClass =
  'flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400';
const muted = 'text-neutral-500 admin-dark:text-neutral-400';

// The API's own address, also when it's given as a path (/api)
const apiBase = () => new URL(import.meta.env.VITE_API_URL, window.location.origin).href.replace(/\/$/, '');

/** One feed: its address to copy, and a click to add it to Google Calendar. */
function Feed({ id, title, help, url }) {
  const { t } = useTranslation(ADMIN_NS);
  const [copied, setCopied] = useState(false);
  // Google Calendar subscribes to a webcal:// address it's handed like this
  const google = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(url.replace(/^https?:/, 'webcal:'))}`;

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-3 rounded-item border border-neutral-200 p-4 admin-dark:border-neutral-700">
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className={`text-sm ${muted}`}>{help}</p>
      </div>
      <input id={id} readOnly value={url} onFocus={(e) => e.target.select()} aria-label={title} className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 font-mono text-xs outline-none admin-dark:border-neutral-600 admin-dark:bg-white/5" />
      <div className="flex flex-wrap gap-2">
        <a href={google} target="_blank" rel="noreferrer" className={goldClass}>
          <CalendarPlus className="size-4" />
          {t('calendarFeeds.addToGoogle')}
        </a>
        <button type="button" onClick={copy} className={secondaryClass}>
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? t('calendarFeeds.copied') : t('calendarFeeds.copy')}
        </button>
      </div>
    </div>
  );
}

/**
 * Your calendar in Google Calendar (or Apple, Outlook): a private address
 * with your jobs, and for those who see the whole calendar one with
 * everyone's, yours marked with a star. New addresses end the old ones.
 */
export default function CalendarFeeds() {
  const { t } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const { hash } = useLocation();
  const { data, error, mutate } = useSWR('calendar-feed/token', api.getById);
  const [renewing, setRenewing] = useState(false);
  const [renewError, setRenewError] = useState(null);
  // Straight here from the calendar's link
  const ref = useRef(null);
  useEffect(() => {
    if (hash === '#agenda' && data) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash, data]);

  const renew = async () => {
    if (!(await confirm({ message: t('calendarFeeds.renewConfirm'), confirmLabel: t('calendarFeeds.renew') }))) return;
    setRenewing(true);
    setRenewError(null);
    try {
      await mutate(await api.post('calendar-feed/token', { arg: {} }), { revalidate: false });
    } catch (err) {
      setRenewError(err);
    } finally {
      setRenewing(false);
    }
  };

  const base = apiBase();
  // Google fetches the feed itself: an address on this computer it can't reach
  const local = /^https?:\/\/(localhost|127\.0\.0\.1)/.test(base);

  return (
    <section id="agenda" ref={ref} className="scroll-mt-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{t('calendarFeeds.title')}</h2>
          <p className={`max-w-2xl text-sm ${muted}`}>{t('calendarFeeds.help')}</p>
        </div>
        {data && (
          <button type="button" onClick={renew} disabled={renewing} className={secondaryClass}>
            <RefreshCw className={`size-4 ${renewing ? 'animate-spin' : ''}`} />
            {t('calendarFeeds.renew')}
          </button>
        )}
      </div>
      <ErrorMessage error={error || renewError} />
      {local && <p className="mb-4 rounded-item bg-amber-50 p-3 text-sm text-amber-800 admin-dark:bg-amber-500/10 admin-dark:text-amber-300">{t('calendarFeeds.localNote')}</p>}
      {data && (
        <div className={`grid gap-4 ${data.everyone ? 'lg:grid-cols-2' : ''}`}>
          <Feed id="feed-mine" title={t('calendarFeeds.mine')} help={t('calendarFeeds.mineHelp')} url={`${base}/calendar-feed/${data.token}.ics`} />
          {data.everyone && <Feed id="feed-all" title={t('calendarFeeds.all')} help={t('calendarFeeds.allHelp')} url={`${base}/calendar-feed/${data.token}-all.ics`} />}
        </div>
      )}
    </section>
  );
}
