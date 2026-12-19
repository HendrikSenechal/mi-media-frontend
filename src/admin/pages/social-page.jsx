import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { Plus, Search, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import Pagination, { PageSizeSelect } from '../components/pagination.jsx';
import SocialPostDialog from '../components/social-post-dialog.jsx';
import { PlatformIcons, PostSwatch, SocialLegend } from '../components/social-parts.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { usePage } from '../pagination.js';
import { formatTime } from '../commissions.js';
import { CONTENT_TYPES, PLATFORMS, STATUSES, TYPE_COLOURS } from '../social.js';

const WHEN = ['upcoming', 'past', 'all'];
const addClass =
  'flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400';
const selectClass =
  'h-8.5 cursor-pointer rounded-full border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-1.5 text-sm outline-none transition focus:border-gold-300';
const optionClass = 'bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white';
const muted = 'text-neutral-500 admin-dark:text-neutral-400';

/** One post in the list: its day, what it is and how far along, its text and where it goes. */
function PostRow({ post, onOpen }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const date = new Date(`${post.plannedAt}:00`);
  return (
    <li>
      <button type="button" onClick={() => onOpen(post)} className="flex w-full cursor-pointer items-center gap-4 rounded-item p-3 text-left transition hover:bg-neutral-50 admin-dark:hover:bg-white/5">
        <span className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-neutral-100 py-1.5 admin-dark:bg-white/10">
          <span className="text-[11px] font-semibold uppercase text-neutral-500 admin-dark:text-neutral-400">{date.toLocaleDateString(i18n.language, { month: 'short' })}</span>
          <span className="text-lg font-bold leading-tight tabular-nums">{date.getDate()}</span>
          <span className="text-[11px] tabular-nums text-neutral-500 admin-dark:text-neutral-400">{formatTime(post.plannedAt, i18n.language)}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate font-semibold">{post.title}</span>
            {post.origin === 'planner' && <Sparkles className="size-3.5 shrink-0 text-gold-300" aria-label={t('social.planner.mark')} />}
          </span>
          <span className={`block truncate text-sm ${muted}`}>{post.caption || t('social.noCaption')}</span>
          <span className={`mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${muted}`}>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: TYPE_COLOURS[post.contentType] }} aria-hidden="true" />
              {t(`social.types.${post.contentType}`)}
            </span>
            <PlatformIcons platforms={post.platforms} />
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2 text-sm font-medium">
          <PostSwatch contentType={post.contentType} status={post.status} className="h-4 w-7" />
          <span className="hidden sm:inline">{t(`social.statuses.${post.status}`)}</span>
        </span>
      </button>
    </li>
  );
}

/**
 * Sociale media > Overzicht: the planned posts, upcoming ones first, to
 * filter by status, platform and type. A click opens a post.
 */
export default function SocialPage() {
  const { t } = useTranslation(ADMIN_NS);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [when, setWhen] = useState('upcoming');
  const [status, setStatus] = useState('');
  const [platform, setPlatform] = useState('');
  const [type, setType] = useState('');
  // { post } to edit one, {} for a new one
  const [dialog, setDialog] = useState(null);

  // Ask the backend once typing pauses
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams({ when, ...(status && { status }), ...(platform && { platform }), ...(type && { type }), ...(query && { search: query }) });
  const { page, setPage, pageSize, setPageSize, onTotal } = usePage(params.toString());
  const { data, error, isLoading } = useSWR(`social-posts?${params}&page=${page}&limit=${pageSize}`, api.getPage, {
    keepPreviousData: true,
    onSuccess: (result) => onTotal(result.total),
  });
  const posts = data?.items;
  const filtered = Boolean(status || platform || type || query);

  const select = (value, onChange, label, options, optionLabel) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className={selectClass}>
      <option value="" className={optionClass}>{label}</option>
      {options.map((option) => (
        <option key={option} value={option} className={optionClass}>{optionLabel(option)}</option>
      ))}
    </select>
  );

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t('social.pageTitle')}</h1>
            <p className={`text-sm ${muted}`}>{t('social.subtitle')}</p>
          </div>
          <button type="button" onClick={() => setDialog({})} className={addClass}>
            <Plus className="size-4" />
            {t('social.add')}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('social.search')}
              aria-label={t('social.search')}
              className="w-full rounded-full border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-1.5 pl-9 pr-3 text-sm outline-none transition focus:border-gold-300"
            />
          </div>
          <div className="flex rounded-full border border-neutral-200 admin-dark:border-neutral-700 p-0.5" role="group" aria-label={t('social.when')}>
            {WHEN.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setWhen(value)}
                aria-pressed={when === value}
                className={`cursor-pointer rounded-full px-3 py-1 text-sm font-medium transition ${
                  when === value ? 'bg-neutral-900 text-white admin-dark:bg-white admin-dark:text-neutral-900' : 'text-neutral-600 admin-dark:text-neutral-300 hover:bg-neutral-100 admin-dark:hover:bg-white/10'
                }`}
              >
                {t(`social.whens.${value}`)}
              </button>
            ))}
          </div>
          {select(status, setStatus, t('social.allStatuses'), STATUSES, (value) => t(`social.statuses.${value}`))}
          {select(platform, setPlatform, t('social.allPlatforms'), PLATFORMS, (value) => t(`social.platforms.${value}`))}
          {select(type, setType, t('social.allTypes'), CONTENT_TYPES, (value) => t(`social.types.${value}`))}
          <PageSizeSelect pageSize={pageSize} setPageSize={setPageSize} />
        </div>

        <SocialLegend />
      </section>

      <ErrorMessage error={error} />

      {isLoading && !posts ? (
        <Loader />
      ) : !posts?.length ? (
        <p className={`rounded-card bg-white p-6 text-center text-sm shadow-sm admin-dark:bg-neutral-800 ${muted}`}>
          {filtered ? t('social.noneFiltered') : t(`social.empty.${when}`)}
        </p>
      ) : (
        <div className="flex flex-col gap-3 rounded-card bg-white p-2 shadow-sm admin-dark:bg-neutral-800">
          <ul className="flex flex-col gap-1">
            {posts.map((post) => (
              <PostRow key={post.id} post={post} onOpen={(p) => setDialog({ post: p })} />
            ))}
          </ul>
          {data.total > pageSize && (
            <div className="border-t border-neutral-100 px-1 pt-3 pb-1 admin-dark:border-white/5">
              <Pagination page={page} total={data.total} setPage={setPage} pageSize={pageSize} />
            </div>
          )}
        </div>
      )}

      {dialog && <SocialPostDialog post={dialog.post} onClose={() => setDialog(null)} />}
    </div>
  );
}
