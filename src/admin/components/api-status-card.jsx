import { useState } from 'react';
import useSWR from 'swr';
import { Bot, Database, HardDrive, LoaderCircle, Map as MapIcon, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { useAuth } from '../contexts/auth.js';
import { ADMIN_NS } from '../i18n/index.js';
import { checkMaps } from '../google-maps.js';
import ErrorMessage from './error-message.jsx';

// The dot per state: green works, amber busy, red needs attention, grey off
const DOTS = {
  ok: 'bg-emerald-500',
  overloaded: 'bg-amber-500',
  slow: 'bg-amber-500',
  limit: 'bg-orange-500',
  key: 'bg-red-500',
  billing: 'bg-red-500',
  model: 'bg-red-500',
  error: 'bg-red-500',
  off: 'bg-neutral-400',
  checking: 'bg-neutral-300',
};
const ICONS = { database: Database, storage: HardDrive, ai: Bot, maps: MapIcon };

/**
 * Whether the services the website depends on work: the database, the
 * photo storage and each AI model (overloaded, out of its free limit, wrong
 * key...), plus Google Maps, which this browser tests itself (its key only
 * works on our own websites). Administrators only, like the route behind
 * it; on the dashboard and in settings. Both check at most once a minute.
 */
export default function ApiStatusCard() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { user } = useAuth();
  const admin = user?.role === 'ADMINISTRATOR';
  const { data, error, isLoading, mutate } = useSWR(admin ? 'status' : null, api.getById, {
    revalidateOnFocus: false,
  });
  const { data: maps, mutate: mutateMaps } = useSWR(admin ? 'maps-status' : null, () => checkMaps(), {
    revalidateOnFocus: false,
  });
  const [refreshing, setRefreshing] = useState(false);

  if (!admin) return null;

  const time = (iso) => new Date(iso).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' });

  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([mutate(api.getById('status?refresh=true'), { revalidate: false }), mutateMaps(checkMaps(true), { revalidate: false })]);
    } finally {
      setRefreshing(false);
    }
  };

  const busy = isLoading || refreshing;
  const services = data ? [...data.services, { key: 'maps', kind: 'maps', job: 'maps', ...(maps ?? { status: 'checking' }) }] : [];

  return (
    <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{t('status.title')}</h2>
          <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">
            {t('status.subtitle')}
            {data && ` ${t('status.checkedAt', { time: time(data.checkedAt) })}`}
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={busy}
          className="flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
          {busy ? t('status.checking') : t('status.refresh')}
        </button>
      </div>

      {error && <ErrorMessage error={error} />}
      {!data && busy && <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('status.checkingHint')}</p>}

      {data && (
        <ul className="flex flex-col divide-y divide-neutral-100 admin-dark:divide-neutral-700">
          {services.map((service) => {
            const Icon = ICONS[service.kind] ?? Bot;
            const title = service.kind === 'ai' ? `${service.name} · ${service.model}` : t(`status.kinds.${service.kind}`);
            return (
              <li key={service.key} className="flex flex-wrap items-start gap-3 py-3">
                <Icon className="mt-0.5 size-4 shrink-0 text-neutral-400" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {title}
                    {service.job && (
                      <span className="ml-2 text-xs font-normal text-neutral-500 admin-dark:text-neutral-400">{t(`status.jobs.${service.job}`)}</span>
                    )}
                  </p>
                  {service.status !== 'ok' && service.status !== 'checking' && (
                    <p className="text-xs text-neutral-500 admin-dark:text-neutral-400" title={service.message}>
                      {t(`status.${service.kind === 'maps' ? 'mapsHints' : 'hints'}.${service.status}`)}
                    </p>
                  )}
                  {service.lastUse && (
                    <p className="text-xs text-neutral-500 admin-dark:text-neutral-400" title={service.lastUse.message}>
                      {t('status.lastUse', { state: t(`status.states.${service.lastUse.status}`), time: time(service.lastUse.at) })}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 text-sm">
                  {service.ms !== undefined && service.status === 'ok' && (
                    <span className="text-xs tabular-nums text-neutral-400">{t('status.ms', { ms: service.ms })}</span>
                  )}
                  <span className={`size-2.5 rounded-full ${DOTS[service.status] ?? DOTS.error}`} aria-hidden="true" />
                  <span className="font-medium">{t(`status.states.${service.status}`)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
