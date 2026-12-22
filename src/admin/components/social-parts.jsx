import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { CONTENT_TYPES, PLATFORM_ICONS, STATUSES, postLook } from '../social.js';
import { formatTime } from '../commissions.js';
import HoverCard from './hover-card.jsx';

/** The logos of where a post goes. */
export function PlatformIcons({ platforms, className = 'size-3.5' }) {
  const { t } = useTranslation(ADMIN_NS);
  return (
    <span className="flex shrink-0 items-center gap-1" title={platforms.map((p) => t(`social.platforms.${p}`)).join(', ')}>
      {platforms.map((platform) => {
        const Icon = PLATFORM_ICONS[platform];
        return Icon ? <Icon key={platform} className={className} /> : null;
      })}
    </span>
  );
}

/**
 * A post in the calendar: its time, title and logos, in its type's colour
 * and its status's fill. A click opens it.
 */
export function PostChip({ post, onOpen, compact = false }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const look = postLook(post.contentType, post.status);
  const details = [
    post.title,
    `${t(`social.types.${post.contentType}`)} · ${t(`social.statuses.${post.status}`)}`,
    post.platforms.map((p) => t(`social.platforms.${p}`)).join(', '),
    formatTime(post.plannedAt, i18n.language),
  ];

  return (
    <HoverCard lines={details}>
      <button
        type="button"
        onClick={() => onOpen(post)}
        style={look.style}
        className={`flex w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-left transition hover:brightness-95 admin-dark:hover:brightness-110 ${look.className} ${compact ? 'py-0 text-xs' : 'py-1 text-sm'}`}
      >
        <span className="shrink-0 tabular-nums opacity-80">{formatTime(post.plannedAt, i18n.language)}</span>
        <span className="truncate font-medium">{post.title}</span>
        {/* In a narrow day cell the title goes first; the tooltip names the channels */}
        <span className={`ml-auto opacity-80 ${compact ? 'hidden 2xl:block' : ''}`}>
          <PlatformIcons platforms={post.platforms} className="size-3" />
        </span>
      </button>
    </HoverCard>
  );
}

/** A small swatch of a type and status, for badges and the legend. */
export function PostSwatch({ contentType, status, className = 'size-3.5' }) {
  const look = postLook(contentType, status);
  return <span aria-hidden="true" style={look.style} className={`inline-block shrink-0 rounded ${look.className} ${className}`} />;
}

/** Which colour is which type, and which fill is which status. */
export function SocialLegend() {
  const { t } = useTranslation(ADMIN_NS);
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
      <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label={t('social.legendTypes')}>
        {CONTENT_TYPES.map((type) => (
          <li key={type} className="flex items-center gap-1.5">
            <PostSwatch contentType={type} status="confirmed" className="size-2.5 rounded-full" />
            {t(`social.types.${type}`)}
          </li>
        ))}
      </ul>
      <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label={t('social.legendStatuses')}>
        {STATUSES.map((status) => (
          <li key={status} className="flex items-center gap-1.5">
            {/* In grey: the fill only, not a kind's colour */}
            <PostSwatch contentType={null} status={status} className="h-3.5 w-6" />
            {t(`social.statuses.${status}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}
