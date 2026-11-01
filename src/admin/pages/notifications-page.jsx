import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, Briefcase, CalendarClock, CheckCheck, Inbox, UsersRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { formatAgo, markAllRead, markRead, useNotifications } from '../notifications.js';

const FILTERS = ['all', 'unread'];
const TYPE_ICONS = { request: Inbox, crew: UsersRound, reminder: CalendarClock, commission: Briefcase };

/** Meldingen: what happened that concerns you, newest first (example data for now). */
export default function NotificationsPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const notifications = useNotifications();
  const [filter, setFilter] = useState('all');
  const unread = notifications.filter((item) => !item.read).length;
  const shown = filter === 'unread' ? notifications.filter((item) => !item.read) : notifications;

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-col gap-3 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t('notifications.title')}</h1>
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('notifications.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={markAllRead}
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

      <p className="rounded-card border border-dashed border-neutral-300 admin-dark:border-neutral-600 px-4 py-3 text-sm text-neutral-500 admin-dark:text-neutral-400">
        {t('notifications.exampleNotice')}
      </p>

      {shown.length ? (
        <ul className="flex flex-col gap-1 rounded-card bg-white admin-dark:bg-neutral-800 p-2 shadow-sm">
          {shown.map((item) => {
            const Icon = TYPE_ICONS[item.type];
            return (
              <li key={item.id}>
                <Link
                  to={adminPath(item.to)}
                  onClick={() => markRead(item.id)}
                  className={`flex items-start gap-3 rounded-item px-3 py-3 transition hover:bg-neutral-100 admin-dark:hover:bg-white/5 ${item.read ? 'opacity-70' : ''}`}
                >
                  <span className="relative mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10">
                    <Icon className="size-4 text-neutral-600 admin-dark:text-neutral-300" />
                    {!item.read && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-(--admin-complement) ring-2 ring-white admin-dark:ring-neutral-800" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className={item.read ? 'font-medium' : 'font-bold'}>{t(`notifications.examples.${item.id}.title`)}</span>
                      <span className="text-xs text-neutral-500 admin-dark:text-neutral-400">{formatAgo(item.createdAt, i18n.resolvedLanguage)}</span>
                    </span>
                    <span className="block text-sm text-neutral-600 admin-dark:text-neutral-300">{t(`notifications.examples.${item.id}.body`)}</span>
                    <span className="mt-1 block text-xs text-neutral-500 admin-dark:text-neutral-400">{t(`notifications.types.${item.type}`)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 text-center text-sm text-neutral-500 admin-dark:text-neutral-400 shadow-sm">
          {t('notifications.empty')}
        </p>
      )}

      <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <BellRing className="mt-0.5 size-5 shrink-0 text-neutral-500 admin-dark:text-neutral-400" />
            <div>
              <h2 className="text-lg font-bold">{t('notifications.push.title')}</h2>
              <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('notifications.push.description')}</p>
            </div>
          </div>
          <span className="rounded-full bg-neutral-100 admin-dark:bg-white/10 px-3 py-1 text-xs font-semibold text-neutral-600 admin-dark:text-neutral-300">
            {t('notifications.push.soon')}
          </span>
        </div>
      </section>
    </div>
  );
}
