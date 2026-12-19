import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { CalendarDays, ExternalLink, Eye, EyeOff, LoaderCircle, Pencil, Pin, PinOff, Plus, RefreshCw, Repeat, Search, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import Pagination, { PageSizeSelect } from '../components/pagination.jsx';
import ContextItemDialog from '../components/context-item-dialog.jsx';
import { PlatformIcons } from '../components/social-parts.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { usePage } from '../pagination.js';
import { AGENT_SOURCES, RELEVANCE_FILTERS, TABS, USEFUL, isContextKey, relevanceBand, relevanceClass } from '../context.js';

const SHOW = ['current', 'dismissed', 'all'];
const addClass =
  'flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400';
const selectClass =
  'h-8.5 cursor-pointer rounded-full border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-1.5 text-sm outline-none transition focus:border-gold-300';
const optionClass = 'bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white';
const iconButtonClass = 'cursor-pointer rounded-full p-1.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-wait admin-dark:text-neutral-400 admin-dark:hover:bg-white/10 admin-dark:hover:text-white';
const muted = 'text-neutral-500 admin-dark:text-neutral-400';

const formatDay = (day, language, options = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(`${day}T00:00:00`).toLocaleDateString(language, options);
const formatMoment = (iso, language) => new Date(iso).toLocaleString(language, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** A relevance (0-100) as a coloured badge. */
function Relevance({ value, className = '' }) {
  const { t } = useTranslation(ADMIN_NS);
  return (
    <span title={t(`context.bands.${relevanceBand(value)}`)} className={`inline-flex h-fit w-10 shrink-0 self-start justify-center rounded-full py-0.5 text-sm font-bold tabular-nums ${relevanceClass(value)} ${className}`}>
      {value}
    </span>
  );
}

/**
 * An agent's state: when it last looked and what it found, when it looks
 * again, and a button to look now. Asks again every few seconds while it's
 * looking, and refreshes the lists when it's done.
 */
function AgentStatus({ source }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);
  const wasRunning = useRef(false);
  const { data } = useSWR('context/runs', api.getById, {
    refreshInterval: (latest) => (latest?.items?.some((s) => s.running) ? 4000 : 60_000),
  });
  const status = data?.items?.find((s) => s.source === source);
  const running = Boolean(status?.running);

  // Done looking: show what it found
  useEffect(() => {
    if (wasRunning.current && !running) mutate((key) => isContextKey(key) && key !== 'context/runs', undefined, { revalidate: true });
    wasRunning.current = running;
  }, [running, mutate]);

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      await api.post(`context/runs/${source}`, { arg: {} });
      await mutate('context/runs');
    } catch (err) {
      setError(err);
    } finally {
      setStarting(false);
    }
  };

  if (!status) return null;
  const last = status.lastRun;

  return (
    <div className="flex flex-col gap-2 rounded-item border border-neutral-200 p-3 text-sm admin-dark:border-neutral-700">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Sparkles className="size-4 shrink-0 text-gold-300" aria-hidden="true" />
        <p className="min-w-0 flex-1">
          <span className="font-semibold">{t(`context.agents.${source}`)}</span>
          <span className={`block ${muted}`}>
            {running
              ? t('context.run.running')
              : !last
                ? t('context.run.never')
                : last.status === 'error'
                  ? t('context.run.failed', { when: formatMoment(last.startedAt, i18n.language) })
                  : t('context.run.last', { when: formatMoment(last.startedAt, i18n.language), found: last.found, count: last.added })}
            {!running && status.automatic && status.nextAt && ` · ${t('context.run.next', { when: formatMoment(status.nextAt, i18n.language) })}`}
            {!status.automatic && ` · ${t('context.run.manualOnly')}`}
          </span>
        </p>
        <button type="button" onClick={start} disabled={running || starting} className="flex cursor-pointer items-center gap-2 rounded-full border border-neutral-300 px-3 py-1.5 font-semibold transition hover:bg-neutral-100 disabled:cursor-wait disabled:opacity-70 admin-dark:border-neutral-600 admin-dark:hover:bg-white/10">
          {running || starting ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
          {running ? t('context.run.busy') : t('context.run.now')}
        </button>
      </div>
      {!running && last?.status === 'error' && last.message && <p className="break-words text-xs text-red-600 admin-dark:text-red-400">{last.message}</p>}
      {!running && last?.status === 'ok' && last.model && <p className={`text-xs ${muted}`}>{t('context.run.model', { model: last.model })}</p>}
      <ErrorMessage error={error} />
    </div>
  );
}

/** One context item: how much it matters, what it is and why, and what you can do with it. */
function ItemRow({ item, onEdit }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(false);

  const change = async (changes) => {
    setBusy(true);
    try {
      await api.patch('context/items', { arg: { id: item.id, ...changes } });
      await mutate(isContextKey, undefined, { revalidate: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className={`flex gap-3 rounded-item p-3 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5 ${item.dismissed ? 'opacity-60' : ''}`}>
      <Relevance value={item.relevance} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          {item.pinned && <Pin className="size-3.5 shrink-0 fill-current text-gold-300" aria-label={t('context.pinned')} />}
          <span className="font-semibold">{item.title}</span>
        </p>
        {item.summary && <p className="mt-0.5 text-sm">{item.summary}</p>}
        {item.reason && (
          <p className={`mt-1 flex gap-1.5 text-sm italic ${muted}`}>
            <Sparkles className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {item.reason}
          </p>
        )}
        <p className={`mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${muted}`}>
          {item.eventDate && (
            <span className="flex items-center gap-1 font-medium text-neutral-700 admin-dark:text-neutral-200">
              {item.yearly ? <Repeat className="size-3.5" /> : <CalendarDays className="size-3.5" />}
              {formatDay(item.eventDate, i18n.language, item.yearly ? { day: 'numeric', month: 'long' } : undefined)}
            </span>
          )}
          {item.niches.map((niche) => (
            <span key={niche} className="rounded-full bg-neutral-100 px-2 py-0.5 admin-dark:bg-white/10">{t(`context.niches.${niche}`)}</span>
          ))}
          {item.platforms.length > 0 && <PlatformIcons platforms={item.platforms} />}
          {item.relevantUntil && <span>{t('context.until', { date: formatDay(item.relevantUntil, i18n.language) })}</span>}
          {item.url && (
            <a href={item.url} target="_blank" rel="noreferrer noopener" className="flex items-center gap-1 underline-offset-2 hover:underline">
              {item.sourceName || new URL(item.url).hostname.replace(/^www\./, '')}
              <ExternalLink className="size-3" />
            </a>
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-start gap-0.5">
        <button type="button" disabled={busy} onClick={() => change({ pinned: !item.pinned })} title={t(item.pinned ? 'context.unpin' : 'context.pin')} aria-label={t(item.pinned ? 'context.unpin' : 'context.pin')} className={iconButtonClass}>
          {item.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
        </button>
        <button type="button" disabled={busy} onClick={() => change({ dismissed: !item.dismissed })} title={t(item.dismissed ? 'context.restore' : 'context.dismiss')} aria-label={t(item.dismissed ? 'context.restore' : 'context.dismiss')} className={iconButtonClass}>
          {item.dismissed ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
        </button>
        {item.source === 'manual' && (
          <button type="button" onClick={() => onEdit(item)} title={t('context.edit')} aria-label={t('context.edit')} className={iconButtonClass}>
            <Pencil className="size-4" />
          </button>
        )}
      </div>
    </li>
  );
}

/** The items of one source (an agent's or your own), a page at a time. */
function ItemList({ source, onEdit }) {
  const { t } = useTranslation(ADMIN_NS);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [show, setShow] = useState('current');
  const [minRelevance, setMinRelevance] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams({ source, show, ...(minRelevance && { minRelevance }), ...(query && { search: query }) });
  const { page, setPage, pageSize, setPageSize, onTotal } = usePage(params.toString());
  const { data, error, isLoading } = useSWR(`context/items?${params}&page=${page}&limit=${pageSize}`, api.getPage, {
    keepPreviousData: true,
    onSuccess: (result) => onTotal(result.total),
  });
  const items = data?.items;
  const filtered = Boolean(query || minRelevance || show !== 'current');

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('context.search')}
            aria-label={t('context.search')}
            className="w-full rounded-full border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-1.5 pl-9 pr-3 text-sm outline-none transition focus:border-gold-300"
          />
        </div>
        <select value={show} onChange={(e) => setShow(e.target.value)} aria-label={t('context.show')} className={selectClass}>
          {SHOW.map((value) => (
            <option key={value} value={value} className={optionClass}>{t(`context.shows.${value}`)}</option>
          ))}
        </select>
        <select value={minRelevance} onChange={(e) => setMinRelevance(Number(e.target.value))} aria-label={t('context.minRelevance')} className={selectClass}>
          {RELEVANCE_FILTERS.map((value) => (
            <option key={value} value={value} className={optionClass}>{t(`context.minRelevances.${value}`)}</option>
          ))}
        </select>
        <PageSizeSelect pageSize={pageSize} setPageSize={setPageSize} />
      </div>

      <ErrorMessage error={error} />
      {isLoading && !items ? (
        <Loader />
      ) : !items?.length ? (
        <p className={`py-6 text-center text-sm ${muted}`}>{filtered ? t('context.noneFiltered') : t(`context.empty.${source}`)}</p>
      ) : (
        <div className="-mx-3 flex flex-col gap-3">
          <ul className="flex flex-col gap-1">
            {items.map((item) => (
              <ItemRow key={item.id} item={item} onEdit={onEdit} />
            ))}
          </ul>
          {data.total > pageSize && (
            <div className="border-t border-neutral-100 px-3 pt-3 admin-dark:border-white/5">
              <Pagination page={page} total={data.total} setPage={setPage} pageSize={pageSize} />
            </div>
          )}
        </div>
      )}
    </>
  );
}

/**
 * The fixed calendar (holidays, days and seasons, worked out per year) with
 * your own dated items, for the coming year, by month.
 */
function CalendarList({ onEdit }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { data, error, isLoading } = useSWR('context/calendar?days=365', api.getById);
  if (isLoading) return <Loader />;
  if (error) return <ErrorMessage error={error} />;

  const months = [];
  for (const entry of data?.items ?? []) {
    const month = entry.date ? entry.date.slice(0, 7) : '';
    if (months.at(-1)?.month !== month) months.push({ month, entries: [] });
    months.at(-1).entries.push(entry);
  }

  return (
    <div className="flex flex-col gap-5">
      <p className={`text-sm ${muted}`}>{t('context.calendarHint')}</p>
      {months.map(({ month, entries }) => (
        <section key={month || 'undated'}>
          <h3 className="mb-1 text-sm font-bold capitalize">{month ? formatDay(`${month}-01`, i18n.language, { month: 'long', year: 'numeric' }) : t('context.undated')}</h3>
          <ul className="-mx-3 flex flex-col">
            {entries.map((entry) => {
              const content = (
                <>
                  <span className={`w-16 shrink-0 text-sm tabular-nums ${muted}`}>{entry.date ? formatDay(entry.date, i18n.language, { weekday: 'short', day: 'numeric' }) : '—'}</span>
                  <Relevance value={entry.relevance} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{entry.title}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${entry.kind === 'own' ? 'bg-gold-100 text-(color:--admin-on-accent)' : 'bg-neutral-100 text-neutral-600 admin-dark:bg-white/10 admin-dark:text-neutral-300'}`}>
                        {t(`context.kinds.${entry.kind}`)}
                      </span>
                    </span>
                    {entry.summary && <span className={`block text-sm ${muted}`}>{entry.summary}</span>}
                  </span>
                </>
              );
              return (
                <li key={entry.key}>
                  {entry.itemId ? (
                    <button type="button" onClick={() => onEdit(entry.itemId)} className="flex w-full cursor-pointer items-start gap-3 rounded-item px-3 py-2 text-left transition hover:bg-neutral-50 admin-dark:hover:bg-white/5">
                      {content}
                    </button>
                  ) : (
                    <div className={`flex items-start gap-3 px-3 py-2 ${entry.relevance < USEFUL ? 'opacity-60' : ''}`}>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * Marketing > Context: what the planner will know. Three AI agents look on
 * their own schedule for news, events and what the platforms' algorithms
 * favour, and score each find for us; with the fixed calendar and your own
 * items, that's the context for a suggested social media planning.
 */
export default function ContextPage() {
  const { t } = useTranslation(ADMIN_NS);
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get('bron')) ? params.get('bron') : TABS[0];
  // { item } to edit one, {} for a new one
  const [dialog, setDialog] = useState(null);
  const agent = AGENT_SOURCES.includes(tab);

  // An own item from the calendar: by its id
  const editById = async (id) => setDialog({ item: await api.getById(`context/items/${id}`) });

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t('context.pageTitle')}</h1>
            <p className={`max-w-2xl text-sm ${muted}`}>{t('context.subtitle')}</p>
          </div>
          <button type="button" onClick={() => setDialog({})} className={addClass}>
            <Plus className="size-4" />
            {t('context.add')}
          </button>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-neutral-200 admin-dark:border-neutral-700" role="tablist">
          {TABS.map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setParams(value === TABS[0] ? {} : { bron: value }, { replace: true })}
              className={`-mb-px cursor-pointer border-b-2 px-3 py-2 text-sm font-semibold transition ${
                tab === value ? 'border-neutral-900 text-neutral-900 admin-dark:border-white admin-dark:text-white' : `border-transparent ${muted} hover:text-neutral-900 admin-dark:hover:text-white`
              }`}
            >
              {t(`context.tabs.${value}`)}
            </button>
          ))}
        </div>

        {agent && <AgentStatus source={tab} />}
        {tab === 'calendar' ? <CalendarList onEdit={editById} /> : <ItemList key={tab} source={tab} onEdit={(item) => setDialog({ item })} />}
      </section>

      {dialog && <ContextItemDialog item={dialog.item} onClose={() => setDialog(null)} />}
    </div>
  );
}
