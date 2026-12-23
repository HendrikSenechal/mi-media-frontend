import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { ExternalLink, Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import Pagination, { PageSizeSelect } from '../components/pagination.jsx';
import ReferencePostDialog from '../components/reference-post-dialog.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { usePage } from '../pagination.js';
import { PLATFORMS, PLATFORM_ICONS, TYPE_COLOURS, isReferenceKey } from '../social.js';

const addClass =
  'flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400';
const muted = 'text-neutral-500 admin-dark:text-neutral-400';
// The AI gets this many per platform (the backend's REFERENCES_PER_PLATFORM)
const FOR_AI = 15;

/** One reference post: its text as posted, what it is and why it's here. */
function ReferenceCard({ reference, onOpen }) {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      await api.patch('reference-posts', { arg: { id: reference.id, active: !reference.active } });
      await mutate(isReferenceKey, undefined, { revalidate: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className={`flex flex-col gap-2 rounded-item border border-neutral-200 p-4 admin-dark:border-neutral-700 ${reference.active ? '' : 'opacity-60'}`}>
      <div className="flex items-start justify-between gap-3">
        <button type="button" onClick={() => onOpen(reference)} className="min-w-0 cursor-pointer text-left font-semibold hover:underline">
          {reference.title || t('references.untitled')}
        </button>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium" title={t('references.activeHint')}>
          <input type="checkbox" checked={reference.active} disabled={busy} onChange={toggle} className="size-4 cursor-pointer accent-neutral-900 admin-dark:accent-white" />
          {t('references.forAi')}
        </label>
      </div>
      <button type="button" onClick={() => onOpen(reference)} className="cursor-pointer whitespace-pre-wrap break-words text-left text-sm line-clamp-6">
        {reference.caption}
      </button>
      {reference.notes && <p className={`text-sm italic ${muted}`}>{reference.notes}</p>}
      <p className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${muted}`}>
        {reference.contentType && (
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: TYPE_COLOURS[reference.contentType] }} aria-hidden="true" />
            {t(`social.types.${reference.contentType}`)}
          </span>
        )}
        {reference.niches.map((niche) => (
          <span key={niche} className="rounded-full bg-neutral-100 px-2 py-0.5 admin-dark:bg-white/10">{t(`context.niches.${niche}`)}</span>
        ))}
        <span>{t(reference.own ? 'references.ownPost' : 'references.otherPost')}</span>
        <span className="tabular-nums">{t('references.characters', { count: reference.caption.length })}</span>
        {reference.url && (
          <a href={reference.url} target="_blank" rel="noreferrer noopener" className="flex items-center gap-1 underline-offset-2 hover:underline">
            {t('references.view')}
            <ExternalLink className="size-3" />
          </a>
        )}
      </p>
    </li>
  );
}

/**
 * Marketing > Referentieposts: per platform, texts in the tone we want. The
 * AI that writes the captions of suggested posts gets the active ones (the
 * newest 15 per platform) as examples.
 */
export default function ReferencesPage() {
  const { t } = useTranslation(ADMIN_NS);
  const [params, setParams] = useSearchParams();
  const platform = PLATFORMS.includes(params.get('platform')) ? params.get('platform') : PLATFORMS[0];
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  // { reference } to edit one, {} for a new one
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: counts } = useSWR('reference-posts/counts', api.getById);
  const countOf = (value) => counts?.items?.find((c) => c.platform === value);
  const filter = new URLSearchParams({ platform, ...(query && { search: query }) });
  const { page, setPage, pageSize, setPageSize, onTotal, fitting, fitRef } = usePage(filter.toString());
  const { data, error, isLoading } = useSWR(`reference-posts?${filter}&page=${page}&limit=${pageSize}`, api.getPage, {
    keepPreviousData: true,
    onSuccess: (result) => onTotal(result.total),
  });
  const references = data?.items;
  const current = countOf(platform);

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex min-h-18 flex-col justify-center gap-3 rounded-card bg-white admin-dark:bg-neutral-800 px-6 py-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t('references.pageTitle')}</h1>
            <p className={`max-w-2xl text-sm ${muted}`}>{t('references.subtitle')}</p>
          </div>
          <button type="button" onClick={() => setDialog({})} className={addClass}>
            <Plus className="size-4" />
            {t('references.add')}
          </button>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-neutral-200 admin-dark:border-neutral-700" role="tablist">
          {PLATFORMS.map((value) => {
            const Icon = PLATFORM_ICONS[value];
            const active = countOf(value)?.active ?? 0;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={platform === value}
                onClick={() => setParams(value === PLATFORMS[0] ? {} : { platform: value }, { replace: true })}
                className={`-mb-px flex cursor-pointer items-center gap-2 border-b-2 px-3 py-2 text-sm font-semibold transition ${
                  platform === value ? 'border-neutral-900 text-neutral-900 admin-dark:border-white admin-dark:text-white' : `border-transparent ${muted} hover:text-neutral-900 admin-dark:hover:text-white`
                }`}
              >
                <Icon className="size-4" />
                {t(`social.platforms.${value}`)}
                {active > 0 && <span className="rounded-full bg-neutral-100 px-1.5 text-xs tabular-nums admin-dark:bg-white/10">{active}</span>}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('references.search')}
              aria-label={t('references.search')}
              className="w-full rounded-full border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-1.5 pl-9 pr-3 text-sm outline-none transition focus:border-gold-300"
            />
          </div>
          <PageSizeSelect pageSize={pageSize} setPageSize={setPageSize} fitting={fitting} />
        </div>
        {current && current.active > 0 && (
          <p className={`text-xs ${muted}`}>{t('references.aiCount', { count: Math.min(current.active, FOR_AI), platform: t(`social.platforms.${platform}`) })}</p>
        )}

        <ErrorMessage error={error} />
        {isLoading && !references ? (
          <Loader />
        ) : !references?.length ? (
          <p className={`py-6 text-center text-sm ${muted}`}>{query ? t('references.noneFiltered') : t('references.empty', { platform: t(`social.platforms.${platform}`) })}</p>
        ) : (
          <>
            <ul ref={fitRef} className="grid gap-3 lg:grid-cols-2">
              {references.map((reference) => (
                <ReferenceCard key={reference.id} reference={reference} onOpen={(r) => setDialog({ reference: r })} />
              ))}
            </ul>
            {data.total > pageSize && (
              <div className="border-t border-neutral-100 pt-3 admin-dark:border-white/5">
                <Pagination page={page} total={data.total} setPage={setPage} pageSize={pageSize} />
              </div>
            )}
          </>
        )}
      </section>

      {dialog && <ReferencePostDialog reference={dialog.reference} platform={platform} onClose={() => setDialog(null)} />}
    </div>
  );
}
