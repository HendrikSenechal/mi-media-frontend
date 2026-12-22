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
import { invalidProps, useFieldErrors } from '../validation.js';
import { PLATFORMS, PLATFORM_ICONS } from '../social.js';
import { NICHES, isContextKey, relevanceBand, relevanceClass } from '../context.js';
import DateInput from './date-input.jsx';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const chipClass = 'flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition';
const offChipClass = 'border-neutral-200 text-neutral-600 hover:bg-neutral-100 admin-dark:border-neutral-700 admin-dark:text-neutral-300 admin-dark:hover:bg-white/10';
const onChipClass = 'border-neutral-900 bg-neutral-900 text-white admin-dark:border-white admin-dark:bg-white admin-dark:text-neutral-900';
const buttonClass =
  'cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';
const secondaryClass =
  'cursor-pointer rounded-full border border-neutral-300 admin-dark:border-neutral-600 px-5 py-2 font-semibold transition hover:bg-neutral-100 admin-dark:hover:bg-white/10';

function itemErrors(values) {
  const errors = {};
  if (!values.title.trim()) errors.title = 'context.errors.title';
  if (values.yearly && !values.eventDate) errors.eventDate = 'context.errors.yearlyDate';
  if (!values.yearly && values.eventDate && values.relevantUntil && values.relevantUntil < values.eventDate) errors.relevantUntil = 'context.errors.until';
  return errors;
}

const toggle = (list, value, order) => (list.includes(value) ? list.filter((v) => v !== value) : order.filter((v) => v === value || list.includes(v)));

/**
 * One of your own context items, to add or change: something the agents
 * can't know (a client's anniversary, a campaign, a quiet month), with how
 * much it matters and, when it has a day, whether it comes back every year.
 */
export default function ContextItemDialog({ item, onClose }) {
  const { t } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const { mutate } = useSWRConfig();
  const creating = !item;
  const [values, setValues] = useState(() => ({
    title: item?.title ?? '',
    summary: item?.summary ?? '',
    eventDate: item?.eventDate ?? '',
    yearly: item?.yearly ?? false,
    relevantUntil: item?.relevantUntil ?? '',
    relevance: item?.relevance ?? 70,
    niches: item?.niches?.filter((n) => n !== 'general') ?? [],
    platforms: item?.platforms ?? [],
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check } = useFieldErrors(itemErrors, values);
  useUnsavedValues(values);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, busy]);

  const refresh = () => mutate(isContextKey, undefined, { revalidate: true });

  const submit = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setBusy(true);
    setError(null);
    try {
      const body = {
        title: values.title.trim(),
        summary: values.summary.trim() || null,
        eventDate: values.eventDate || null,
        yearly: values.yearly,
        relevantUntil: values.yearly ? null : values.relevantUntil || null,
        relevance: Number(values.relevance),
        niches: values.niches.length ? values.niches : ['general'],
        platforms: values.platforms,
      };
      if (creating) await api.post('context/items', { arg: body });
      else await api.patch('context/items', { arg: { id: item.id, ...body } });
      await refresh();
      onClose();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!(await confirm({ message: t('context.deleteConfirm', { title: item.title }), confirmLabel: t('common.delete') }))) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteById('context/items', { arg: item.id });
      await refresh();
      onClose();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  const relevance = Number(values.relevance);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <form
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="context-dialog-title"
        className="admin-menu-in flex max-h-full w-full max-w-2xl flex-col gap-4 overflow-y-auto rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="context-dialog-title" className="text-lg font-bold">{t(creating ? 'context.createTitle' : 'context.editTitle')}</h2>
            <p className="text-xs text-neutral-500 admin-dark:text-neutral-400">{t('context.manualHint')}</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label={t('users.close')} className="cursor-pointer rounded-full p-1.5 text-neutral-500 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
            <X className="size-4" />
          </button>
        </div>

        <Field id="context-title" label={t('context.fields.title')} error={errors.title}>
          <input id="context-title" {...invalidProps('context-title', errors.title)} value={values.title} onChange={set('title')} placeholder={t('context.fields.titlePlaceholder')} className={inputClass} />
        </Field>

        <Field id="context-summary" label={t('context.fields.summary')} hint={t('context.fields.summaryHint')}>
          <textarea id="context-summary" rows={3} value={values.summary} onChange={set('summary')} className={`${inputClass} resize-y`} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Field id="context-date" label={t('context.fields.eventDate')} error={errors.eventDate}>
              <DateInput id="context-date" {...invalidProps('context-date', errors.eventDate)} value={values.eventDate} onChange={set('eventDate')} className={inputClass} />
            </Field>
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={values.yearly} onChange={set('yearly')} className="size-4 cursor-pointer accent-neutral-900 admin-dark:accent-white" />
              {t('context.fields.yearly')}
            </label>
          </div>
          {!values.yearly && (
            <Field id="context-until" label={t('context.fields.relevantUntil')} hint={t('context.fields.relevantUntilHint')} error={errors.relevantUntil}>
              <DateInput id="context-until" {...invalidProps('context-until', errors.relevantUntil)} value={values.relevantUntil} onChange={set('relevantUntil')} className={inputClass} />
            </Field>
          )}
        </div>

        <div>
          <label htmlFor="context-relevance" className="mb-1 flex items-center justify-between text-sm font-semibold">
            {t('context.fields.relevance')}
            <span className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${relevanceClass(relevance)}`}>
              {relevance} · {t(`context.bands.${relevanceBand(relevance)}`)}
            </span>
          </label>
          <input id="context-relevance" type="range" min={0} max={100} step={5} value={values.relevance} onChange={set('relevance')} className="w-full cursor-pointer accent-neutral-900 admin-dark:accent-white" />
        </div>

        <fieldset>
          <legend className="mb-1 text-sm font-semibold">{t('context.fields.niches')}</legend>
          <div className="flex flex-wrap gap-2">
            {NICHES.filter((n) => n !== 'general').map((niche) => {
              const on = values.niches.includes(niche);
              return (
                <button key={niche} type="button" aria-pressed={on} onClick={() => setValues((v) => ({ ...v, niches: toggle(v.niches, niche, NICHES) }))} className={`${chipClass} ${on ? onChipClass : offChipClass}`}>
                  {t(`context.niches.${niche}`)}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-xs text-neutral-500 admin-dark:text-neutral-400">{t('context.fields.nichesHint')}</p>
        </fieldset>

        <fieldset>
          <legend className="mb-1 text-sm font-semibold">{t('context.fields.platforms')}</legend>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map((platform) => {
              const Icon = PLATFORM_ICONS[platform];
              const on = values.platforms.includes(platform);
              return (
                <button key={platform} type="button" aria-pressed={on} onClick={() => setValues((v) => ({ ...v, platforms: toggle(v.platforms, platform, PLATFORMS) }))} className={`${chipClass} ${on ? onChipClass : offChipClass}`}>
                  <Icon className="size-4" />
                  {t(`social.platforms.${platform}`)}
                </button>
              );
            })}
          </div>
        </fieldset>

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
            <button type="submit" disabled={busy} className={buttonClass}>{t(creating ? 'context.add' : 'social.save')}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
