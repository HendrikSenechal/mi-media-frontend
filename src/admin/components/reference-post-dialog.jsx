import { useEffect, useState } from 'react';
import { useSWRConfig } from 'swr';
import { Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from './error-message.jsx';
import Field from './field.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useUnsavedValues } from '../contexts/unsaved.js';
import { useConfirm } from '../contexts/confirm.js';
import { dangerClass } from '../buttons.js';
import { invalidProps, isWebsite, useFieldErrors } from '../validation.js';
import { CAPTION_LIMITS, CONTENT_TYPES, PLATFORMS, PLATFORM_ICONS, TYPE_COLOURS, isReferenceKey } from '../social.js';
import { NICHES } from '../context.js';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const chipClass = 'flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition';
const offChipClass = 'border-neutral-200 text-neutral-600 hover:bg-neutral-100 admin-dark:border-neutral-700 admin-dark:text-neutral-300 admin-dark:hover:bg-white/10';
const onChipClass = 'border-neutral-900 bg-neutral-900 text-white admin-dark:border-white admin-dark:bg-white admin-dark:text-neutral-900';
const buttonClass =
  'cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';
const secondaryClass =
  'cursor-pointer rounded-full border border-neutral-300 admin-dark:border-neutral-600 px-5 py-2 font-semibold transition hover:bg-neutral-100 admin-dark:hover:bg-white/10';

function referenceErrors(values) {
  const errors = {};
  if (!values.caption.trim()) errors.caption = 'references.errors.caption';
  if (values.url.trim() && !isWebsite(values.url)) errors.url = 'references.errors.url';
  return errors;
}

/**
 * A reference post to add or change: a text in the tone we want for one
 * platform, and what's good about it. `platform` is the tab it's added from.
 */
export default function ReferencePostDialog({ reference, platform, onClose }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const { mutate } = useSWRConfig();
  const creating = !reference;
  const [values, setValues] = useState(() => ({
    platform: reference?.platform ?? platform ?? 'instagram',
    title: reference?.title ?? '',
    caption: reference?.caption ?? '',
    contentType: reference?.contentType ?? '',
    niches: reference?.niches?.filter((n) => n !== 'general') ?? [],
    url: reference?.url ?? '',
    own: reference?.own ?? true,
    notes: reference?.notes ?? '',
    active: reference?.active ?? true,
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check } = useFieldErrors(referenceErrors, values);
  useUnsavedValues(values);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const limit = CAPTION_LIMITS[values.platform];
  const tooLong = values.caption.length > limit;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, busy]);

  const refresh = () => mutate(isReferenceKey, undefined, { revalidate: true });

  const submit = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setBusy(true);
    setError(null);
    try {
      const url = values.url.trim();
      const body = {
        platform: values.platform,
        title: values.title.trim() || null,
        caption: values.caption,
        contentType: values.contentType || null,
        niches: values.niches.length ? values.niches : ['general'],
        url: url ? (/^https?:\/\//i.test(url) ? url : `https://${url}`) : null,
        own: values.own,
        notes: values.notes.trim() || null,
        active: values.active,
      };
      if (creating) await api.post('reference-posts', { arg: body });
      else await api.patch('reference-posts', { arg: { id: reference.id, ...body } });
      await refresh();
      onClose();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!(await confirm({ message: t('references.deleteConfirm'), confirmLabel: t('common.delete') }))) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteById('reference-posts', { arg: reference.id });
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
        aria-labelledby="reference-dialog-title"
        className="admin-menu-in flex max-h-full w-full max-w-2xl flex-col gap-4 overflow-y-auto rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="reference-dialog-title" className="text-lg font-bold">{t(creating ? 'references.createTitle' : 'references.editTitle')}</h2>
            <p className="text-xs text-neutral-500 admin-dark:text-neutral-400">{t('references.dialogHint')}</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label={t('users.close')} className="cursor-pointer rounded-full p-1.5 text-neutral-500 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
            <X className="size-4" />
          </button>
        </div>

        <fieldset>
          <legend className="mb-1 text-sm font-semibold">{t('references.fields.platform')}</legend>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map((value) => {
              const Icon = PLATFORM_ICONS[value];
              return (
                <button key={value} type="button" aria-pressed={values.platform === value} onClick={() => setValues((v) => ({ ...v, platform: value }))} className={`${chipClass} ${values.platform === value ? onChipClass : offChipClass}`}>
                  <Icon className="size-4" />
                  {t(`social.platforms.${value}`)}
                </button>
              );
            })}
          </div>
        </fieldset>

        <Field id="reference-caption" label={t('references.fields.caption')} error={errors.caption} hint={t('social.captionCount', { count: values.caption.length, limit: limit.toLocaleString(i18n.language), platform: t(`social.platforms.${values.platform}`) })}>
          <textarea id="reference-caption" {...invalidProps('reference-caption', errors.caption)} rows={8} value={values.caption} onChange={set('caption')} placeholder={t('references.fields.captionPlaceholder')} className={`${inputClass} resize-y ${tooLong ? 'border-amber-500' : ''}`} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="reference-title" label={t('references.fields.title')}>
            <input id="reference-title" value={values.title} onChange={set('title')} placeholder={t('references.fields.titlePlaceholder')} className={inputClass} />
          </Field>
          <Field id="reference-url" label={t('references.fields.url')} error={errors.url}>
            <input id="reference-url" {...invalidProps('reference-url', errors.url)} type="url" value={values.url} onChange={set('url')} placeholder="https://www.instagram.com/p/…" className={inputClass} />
          </Field>
        </div>

        <fieldset>
          <legend className="mb-1 text-sm font-semibold">{t('references.fields.contentType')}</legend>
          <div className="flex flex-wrap gap-2">
            {CONTENT_TYPES.map((type) => (
              <button key={type} type="button" aria-pressed={values.contentType === type} onClick={() => setValues((v) => ({ ...v, contentType: v.contentType === type ? '' : type }))} className={`${chipClass} ${values.contentType === type ? onChipClass : offChipClass}`}>
                <span className="size-2.5 rounded-full" style={{ backgroundColor: TYPE_COLOURS[type] }} aria-hidden="true" />
                {t(`social.types.${type}`)}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1 text-sm font-semibold">{t('context.fields.niches')}</legend>
          <div className="flex flex-wrap gap-2">
            {NICHES.filter((n) => n !== 'general').map((niche) => {
              const on = values.niches.includes(niche);
              return (
                <button key={niche} type="button" aria-pressed={on} onClick={() => setValues((v) => ({ ...v, niches: on ? v.niches.filter((n) => n !== niche) : NICHES.filter((n) => n === niche || v.niches.includes(n)) }))} className={`${chipClass} ${on ? onChipClass : offChipClass}`}>
                  {t(`context.niches.${niche}`)}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-xs text-neutral-500 admin-dark:text-neutral-400">{t('context.fields.nichesHint')}</p>
        </fieldset>

        <Field id="reference-notes" label={t('references.fields.notes')} hint={t('references.fields.notesHint')}>
          <textarea id="reference-notes" rows={2} value={values.notes} onChange={set('notes')} className={`${inputClass} resize-y`} />
        </Field>

        <div className="flex flex-col gap-2 text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={values.own} onChange={set('own')} className="size-4 cursor-pointer accent-neutral-900 admin-dark:accent-white" />
            {t('references.fields.own')}
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={values.active} onChange={set('active')} className="size-4 cursor-pointer accent-neutral-900 admin-dark:accent-white" />
            {t('references.fields.active')}
          </label>
        </div>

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
            <button type="submit" disabled={busy} className={buttonClass}>{t(creating ? 'references.add' : 'social.save')}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
