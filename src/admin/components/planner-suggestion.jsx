import { Link } from 'react-router-dom';
import { ImageOff, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';

/**
 * What the content planner (the photo pipeline on the NAS) put with its
 * suggestion: why, its photos (thumbnails served by the NAS, else their
 * reference), the album and the context it builds on, and its models.
 */
export default function PlannerSuggestion({ post }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const muted = 'text-neutral-500 admin-dark:text-neutral-400';

  return (
    <section className="flex flex-col gap-3 rounded-item border border-gold-200/60 bg-gold-100/20 p-4 text-sm admin-dark:border-gold-300/30 admin-dark:bg-gold-300/5">
      <p className="flex items-center gap-2 font-semibold">
        <Sparkles className="size-4 text-gold-300" aria-hidden="true" />
        {t('social.planner.title')}
      </p>
      {post.reason && <p>{post.reason}</p>}

      {post.photos.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label={t('social.planner.photos')}>
          {post.photos.map((photo) => {
            const score = photo.score !== null && t('social.planner.score', { score: photo.score.toLocaleString(i18n.language, { maximumFractionDigits: 2 }) });
            const details = [photo.category, score].filter(Boolean).join(' · ');
            return (
              <li key={photo.ref} title={`${photo.ref}${details ? `\n${details}` : ''}`} className="flex w-24 flex-col gap-1">
                {photo.thumbnailUrl ? (
                  <img src={photo.thumbnailUrl} alt="" loading="lazy" className="aspect-square w-full rounded-md bg-neutral-200 object-cover admin-dark:bg-white/10" />
                ) : (
                  <span className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-md bg-neutral-200 p-1 text-center admin-dark:bg-white/10">
                    <ImageOff className={`size-4 ${muted}`} aria-hidden="true" />
                    <span className={`line-clamp-2 break-all text-[10px] ${muted}`}>{photo.ref.split('/').pop()}</span>
                  </span>
                )}
                {photo.category && <span className={`truncate text-[11px] font-medium ${muted}`}>{photo.category}</span>}
                {score && <span className={`-mt-1 text-[11px] tabular-nums ${muted}`}>{score}</span>}
              </li>
            );
          })}
        </ul>
      )}

      <dl className={`grid gap-x-3 gap-y-1 text-xs sm:grid-cols-[auto_1fr] ${muted}`}>
        {post.commission && (
          <>
            <dt className="font-semibold">{t('social.planner.album')}</dt>
            <dd>
              <Link to={adminPath(`/commissies/${post.commission.id}`)} className="underline-offset-2 hover:underline">{post.commission.title}</Link>
            </dd>
          </>
        )}
        {post.context.length > 0 && (
          <>
            <dt className="font-semibold">{t('social.planner.context')}</dt>
            <dd className="flex flex-wrap gap-1">
              {post.context.map((item) => (
                <span key={item.id} className="rounded-full bg-neutral-100 px-2 py-0.5 admin-dark:bg-white/10">{item.title}</span>
              ))}
            </dd>
          </>
        )}
        {post.modelVersion && (
          <>
            <dt className="font-semibold">{t('social.planner.model')}</dt>
            <dd className="break-all">{post.modelVersion}</dd>
          </>
        )}
      </dl>
    </section>
  );
}
