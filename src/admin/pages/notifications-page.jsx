import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellOff, BellRing, CalendarPlus, CalendarX, CheckCheck, CircleCheck, CircleX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ErrorMessage from '../components/error-message.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { createdAt, formatAgo, notificationPath, notificationValues, useMarkRead, useNotifications } from '../notifications.js';
import { disablePush, enablePush, pushState } from '../push.js';

const FILTERS = ['all', 'unread'];
const TYPE_ICONS = { assigned: CalendarPlus, unassigned: CalendarX, accepted: CircleCheck, declined: CircleX };

/** Push messages on this phone or browser: on, off, or why they can't be. */
function PushCard() {
  const { t } = useTranslation(ADMIN_NS);
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    pushState().then(setState);
  }, []);

  const toggle = async () => {
    setBusy(true);
    setError(null);
    try {
      setState(await (state === 'on' ? disablePush() : enablePush()));
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {state === 'on' ? <BellRing className="mt-0.5 size-5 shrink-0 text-gold-200" /> : <BellOff className="mt-0.5 size-5 shrink-0 text-neutral-500 admin-dark:text-neutral-400" />}
          <div>
            <h2 className="text-lg font-bold">{t('notifications.push.title')}</h2>
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{state ? t(`notifications.push.states.${state}`) : '…'}</p>
          </div>
        </div>
        {(state === 'on' || state === 'off') && (
          <button
            type="button"
            onClick={toggle}
            disabled={busy}
            className={`flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold transition disabled:cursor-wait disabled:opacity-60 ${
              state === 'on'
                ? 'border border-neutral-200 font-medium hover:bg-neutral-100 admin-dark:border-neutral-700 admin-dark:hover:bg-white/10'
                : 'bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 text-(color:--admin-on-accent) hover:from-gold-200 hover:via-gold-300 hover:to-gold-400'
            }`}
          >
            {state === 'on' ? <BellOff className="size-4" /> : <BellRing className="size-4" />}
            {state === 'on' ? t('notifications.push.disable') : t('notifications.push.enable')}
          </button>
        )}
      </div>
      <ErrorMessage error={error} />
    </section>
  );
}

/** Meldingen: what happened that's for you, newest first, and push on this device. */
export default function NotificationsPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { items, unread } = useNotifications();
  const markRead = useMarkRead();
  const [filter, setFilter] = useState('all');
  const shown = filter === 'unread' ? items.filter((item) => !item.read) : items;

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-col gap-3 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t('notifications.title')}</h1>
          </div>
          <button
            type="button"
            onClick={() => markRead()}
            disabled={!unread}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-neutral-300 admin-dark:border-neutral-600 px-4 py-2 text-sm font-semibold transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent"
          >
            <CheckCheck className="size-4" />
            {t('notifications.markAllRead')}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-full border border-neutral-200 admin-dark:border-neutral-700 p-0.5" role="group" aria-label={t('notifications.filter')}>
            {FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={filter === value}
                className={`cursor-pointer rounded-full px-3 py-1 text-sm font-medium transition ${
                  filter === value ? 'bg-neutral-900 text-white admin-dark:bg-white admin-dark:text-neutral-900' : 'text-neutral-600 admin-dark:text-neutral-300 hover:bg-neutral-100 admin-dark:hover:bg-white/10'
                }`}
              >
                {t(`notifications.filters.${value}`)}
                {value === 'unread' && unread > 0 && ` (${unread})`}
              </button>
            ))}
          </div>
        </div>
      </section>

      <PushCard />

      {shown.length ? (
        <ul className="flex flex-col gap-1 rounded-card bg-white admin-dark:bg-neutral-800 p-2 shadow-sm">
          {shown.map((item) => {
            const Icon = TYPE_ICONS[item.type] ?? BellRing;
            const values = notificationValues(item, i18n.resolvedLanguage);
            return (
              <li key={item.id}>
                <Link
                  to={adminPath(notificationPath(item))}
                  onClick={() => !item.read && markRead(item.id)}
                  className={`flex items-start gap-3 rounded-item px-3 py-3 transition hover:bg-neutral-100 admin-dark:hover:bg-white/5 ${item.read ? 'opacity-70' : ''}`}
                >
                  <span className="relative mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10">
                    <Icon className="size-4 text-neutral-600 admin-dark:text-neutral-300" />
                    {!item.read && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-(--admin-complement) ring-2 ring-white admin-dark:ring-neutral-800" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className={item.read ? 'font-medium' : 'font-bold'}>{t(`notifications.kinds.${item.type}.title`, values)}</span>
                      <span className="text-xs text-neutral-500 admin-dark:text-neutral-400">{formatAgo(createdAt(item), i18n.resolvedLanguage)}</span>
                    </span>
                    <span className="block text-sm text-neutral-600 admin-dark:text-neutral-300">{t(`notifications.kinds.${item.type}.body`, values)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 text-center text-sm text-neutral-500 admin-dark:text-neutral-400 shadow-sm">
          {filter === 'unread' ? t('notifications.empty') : t('notifications.none')}
        </p>
      )}
    </div>
  );
}
