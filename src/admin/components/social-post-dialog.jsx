import { useEffect, useState } from 'react';
import { useSWRConfig } from 'swr';
import { Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from './error-message.jsx';
import Field from './field.jsx';
import { PostSwatch } from './social-parts.jsx';
import PlannerSuggestion from './planner-suggestion.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useUnsavedValues } from '../contexts/unsaved.js';
import { useConfirm } from '../contexts/confirm.js';
import { dangerClass } from '../buttons.js';
import { invalidProps, useFieldErrors } from '../validation.js';
import { CONTENT_TYPES, PLATFORMS, PLATFORM_ICONS, STATUSES, TYPE_COLOURS, captionLimit, isSocialKey } from '../social.js';
import DateInput from './date-input.jsx';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const chipClass =
  'flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition disabled:cursor-wait';
const offChipClass = 'border-neutral-200 text-neutral-600 hover:bg-neutral-100 admin-dark:border-neutral-700 admin-dark:text-neutral-300 admin-dark:hover:bg-white/10';
const onChipClass = 'border-neutral-900 bg-neutral-900 text-white admin-dark:border-white admin-dark:bg-white admin-dark:text-neutral-900';
const buttonClass =
  'cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';
const secondaryClass =
  'cursor-pointer rounded-full border border-neutral-300 admin-dark:border-neutral-600 px-5 py-2 font-semibold transition hover:bg-neutral-100 admin-dark:hover:bg-white/10';

function postErrors(values) {
  const errors = {};
  if (!values.title.trim()) errors.title = 'social.errors.title';
  if (!values.platforms.length) errors.platforms = 'social.errors.platforms';
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(values.plannedAt)) errors.plannedAt = 'social.errors.plannedAt';
  return errors;
}

/**
 * A planned post to add or change: what it is, where and when it goes out,
 * how far along it is, and its text. `post` to edit one, `day` (2027-06-12)
 * for a new one on that day.
 */
export default function SocialPostDialog({ post, day, onClose }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const { mutate } = useSWRConfig();
  const creating = !post;
  const [values, setValues] = useState(() => ({
    title: post?.title ?? '',
    plannedAt: post?.plannedAt ?? (day ? `${day}T12:00` : ''),
    status: post?.status ?? 'draft',
    contentType: post?.contentType ?? 'photo',
    platforms: post?.platforms ?? ['instagram'],
    caption: post?.caption ?? '',
    notes: post?.notes ?? '',
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check } = useFieldErrors(postErrors, values);
  useUnsavedValues(values);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const togglePlatform = (platform) =>
    setValues((v) => ({
      ...v,
      platforms: v.platforms.includes(platform) ? v.platforms.filter((p) => p !== platform) : PLATFORMS.filter((p) => p === platform || v.platforms.includes(p)),
    }));
  const limit = captionLimit(values.platforms);
  const tooLong = limit && values.caption.length > limit.limit;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, busy]);

  const refresh = () => mutate(isSocialKey, undefined, { revalidate: true });

  const submit = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setBusy(true);
    setError(null);
    try {
      const body = { ...values, title: values.title.trim(), caption: values.caption || null, notes: values.notes || null };
      if (creating) await api.post('social-posts', { arg: body });
      else await api.patch('social-posts', { arg: { id: post.id, ...body } });
      await refresh();
      onClose();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!(await confirm({ message: t('social.deleteConfirm', { title: post.title }), confirmLabel: t('common.delete') }))) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteById('social-posts', { arg: post.id });
      await refresh();
      onClose();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <form
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="social-dialog-title"
        className="admin-menu-in flex max-h-full w-full max-w-2xl flex-col gap-4 overflow-y-auto rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="social-dialog-title" className="text-lg font-bold">{t(creating ? 'social.createTitle' : 'social.editTitle')}</h2>
            {post?.createdBy && (
              <p className="text-xs text-neutral-500 admin-dark:text-neutral-400">
                {t('social.createdBy', { name: post.createdBy.name, date: new Date(post.createdAt).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long' }) })}
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label={t('users.close')} className="cursor-pointer rounded-full p-1.5 text-neutral-500 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
            <X className="size-4" />
          </button>
        </div>

        {post?.origin === 'planner' && <PlannerSuggestion post={post} />}

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <Field id="social-title" label={t('social.title')} error={errors.title}>
            <input id="social-title" {...invalidProps('social-title', errors.title)} value={values.title} onChange={set('title')} placeholder={t('social.titlePlaceholder')} className={inputClass} />
          </Field>
          <Field id="social-planned" label={t('social.plannedAt')} error={errors.plannedAt}>
            <DateInput id="social-planned" {...invalidProps('social-planned', errors.plannedAt)} withTime required value={values.plannedAt} onChange={set('plannedAt')} className={inputClass} />
          </Field>
        </div>

        {/* How far along: the fill it gets in the calendar */}
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">{t('social.status')}</legend>
          <div className="flex flex-wrap gap-2">
            {STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={values.status === status}
                onClick={() => setValues((v) => ({ ...v, status }))}
                className={`${chipClass} ${values.status === status ? onChipClass : offChipClass}`}
              >
                <PostSwatch contentType={values.contentType} status={status} className="h-3.5 w-6" />
                {t(`social.statuses.${status}`)}
              </button>
            ))}
          </div>
        </fieldset>

        {/* What it is: its colour */}
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">{t('social.type')}</legend>
          <div className="flex flex-wrap gap-2">
            {CONTENT_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={values.contentType === type}
                onClick={() => setValues((v) => ({ ...v, contentType: type }))}
                className={`${chipClass} ${values.contentType === type ? onChipClass : offChipClass}`}
              >
                <span className="size-2.5 rounded-full" style={{ backgroundColor: TYPE_COLOURS[type] }} aria-hidden="true" />
                {t(`social.types.${type}`)}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1 text-sm font-semibold">{t('social.platformsLabel')}</legend>
          <div className="flex flex-wrap gap-2" {...invalidProps('social-platforms', errors.platforms)}>
            {PLATFORMS.map((platform) => {
              const Icon = PLATFORM_ICONS[platform];
              const on = values.platforms.includes(platform);
              return (
                <button key={platform} type="button" aria-pressed={on} onClick={() => togglePlatform(platform)} className={`${chipClass} ${on ? onChipClass : offChipClass}`}>
                  <Icon className="size-4" />
                  {t(`social.platforms.${platform}`)}
                </button>
              );
            })}
          </div>
          {errors.platforms && <p id="social-platforms-error" className="mt-1 text-sm text-red-600 admin-dark:text-red-400">{t(errors.platforms)}</p>}
        </fieldset>

        <Field
          id="social-caption"
          label={t('social.caption')}
          hint={limit && t('social.captionCount', { count: values.caption.length, limit: limit.limit.toLocaleString(i18n.language), platform: t(`social.platforms.${limit.platform}`) })}
        >
          <textarea id="social-caption" rows={6} value={values.caption} onChange={set('caption')} placeholder={t('social.captionPlaceholder')} className={`${inputClass} resize-y ${tooLong ? 'border-amber-500' : ''}`} />
        </Field>
        {tooLong && <p className="-mt-3 text-xs font-medium text-amber-600 admin-dark:text-amber-400">{t('social.captionTooLong', { platform: t(`social.platforms.${limit.platform}`) })}</p>}

        <Field id="social-notes" label={t('social.notes')} hint={t('social.notesHint')}>
          <textarea id="social-notes" rows={2} value={values.notes} onChange={set('notes')} className={`${inputClass} resize-y`} />
        </Field>

        {error && <ErrorMessage error={error} />}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            {!creating && (
              <button type="button" onClick={remove} disabled={busy} className={`flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 ${dangerClass}`}>
                <Trash2 className="size-4" />
                {t('common.delete')}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={onClose} disabled={busy} className={secondaryClass}>{t('users.cancel')}</button>
            <button type="submit" disabled={busy} className={buttonClass}>{t(creating ? 'social.add' : 'social.save')}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
