import { useEffect, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import DateInput from '../components/date-input.jsx';
import ErrorMessage from '../components/error-message.jsx';
import Field from '../components/field.jsx';
import Loader from '../components/loader.jsx';
import Select from '../components/select.jsx';
import { dangerClass } from '../buttons.js';
import { useConfirm } from '../contexts/confirm.js';
import { useUnsavedValues } from '../contexts/unsaved.js';
import { isContextKey } from '../context.js';
import { ADMIN_NS } from '../i18n/index.js';
import { invalidProps, useFieldErrors } from '../validation.js';

const KEY = 'calendar-days';
const KINDS = ['holiday', 'day'];
const muted = 'text-neutral-500 admin-dark:text-neutral-400';
const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const addClass =
  'flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400';
const buttonClass =
  'cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';
const secondaryClass =
  'cursor-pointer rounded-full border border-neutral-300 admin-dark:border-neutral-600 px-5 py-2 font-semibold transition hover:bg-neutral-100 admin-dark:hover:bg-white/10';

const formatDay = (day, language, options) => new Date(`${day}T00:00:00`).toLocaleDateString(language, options);
const isWhole = (value, max) => /^\d+$/.test(String(value).trim()) && Number(value) <= max;

function dayErrors(values) {
  const errors = {};
  if (!values.title.trim()) errors.title = 'holidays.errors.title';
  if (values.own && !values.date) errors.date = 'holidays.errors.date';
  if (!isWhole(values.percentage, 1000)) errors.percentage = 'holidays.errors.percentage';
  return errors;
}

// Where a day is saved: a fixed one by its name, an own one by its id
const pathOf = (day) => (day.id === null ? `${KEY}/fixed/${day.key}` : `${KEY}/${day.id}`);

/** A day to change, or a new one of your own. A fixed one keeps its date: that's worked out every year. */
function DayDialog({ day, onClose, onChanged }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const own = !day || day.id !== null;
  const [values, setValues] = useState(() => ({
    own,
    title: day?.title ?? '',
    summary: day?.summary ?? '',
    date: day?.startDate ?? '',
    yearly: day?.yearly ?? true,
    kind: day?.kind ?? 'holiday',
    percentage: String(day?.percentage ?? 150),
    relevance: day?.relevance ?? 50,
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check } = useFieldErrors(dayErrors, values);
  useUnsavedValues(values);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, busy]);

  const run = async (action) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      await onChanged();
      onClose();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  const fields = {
    title: values.title.trim(),
    summary: values.summary.trim() || null,
    relevance: Number(values.relevance),
    percentage: Number(values.percentage),
  };

  const submit = (e) => {
    e.preventDefault();
    if (!check()) return;
    const arg = own ? { ...fields, date: values.date, yearly: values.yearly, kind: values.kind } : fields;
    run(() => (day ? api.put(pathOf(day), { arg }) : api.post(KEY, { arg })));
  };

  const remove = async () => {
    if (!(await confirm({ message: t(own ? 'holidays.deleteConfirm' : 'holidays.hideConfirm', { title: day.title }), confirmLabel: t('common.delete') }))) return;
    // A fixed day can come back, so it's only taken out, as it is now
    const { title, summary, relevance, percentage } = day;
    run(() => (own ? api.deleteById(KEY, { arg: day.id }) : api.put(pathOf(day), { arg: { title, summary, relevance, percentage, hidden: true } })));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <form onSubmit={submit} noValidate role="dialog" aria-modal="true" aria-labelledby="day-dialog-title" className="admin-menu-in flex max-h-full w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-card bg-white p-6 shadow-xl admin-dark:bg-neutral-800">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="day-dialog-title" className="text-lg font-bold">{t(day ? 'holidays.editTitle' : 'holidays.createTitle')}</h2>
            {!own && (
              <p className={`text-xs ${muted}`}>
                {t('holidays.fixedDate', { date: formatDay(day.date, i18n.language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) })}
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label={t('users.close')} className="cursor-pointer rounded-full p-1.5 text-neutral-500 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
            <X className="size-4" />
          </button>
        </div>

        <Field id="day-title" label={t('holidays.fields.title')} error={errors.title}>
          <input id="day-title" {...invalidProps('day-title', errors.title)} value={values.title} onChange={set('title')} maxLength={255} className={inputClass} />
        </Field>

        {own && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Field id="day-date" label={t('holidays.fields.date')} error={errors.date}>
                <DateInput id="day-date" {...invalidProps('day-date', errors.date)} value={values.date} onChange={set('date')} className={inputClass} />
              </Field>
              <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={values.yearly} onChange={set('yearly')} className="size-4 accent-gold-300" />
                {t('context.fields.yearly')}
              </label>
            </div>
            <Field id="day-kind" label={t('holidays.fields.kind')}>
              <Select id="day-kind" value={values.kind} onChange={(value) => set('kind')({ target: { value } })} options={KINDS.map((kind) => ({ value: kind, label: t(`context.kinds.${kind}`) }))} />
            </Field>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {/* A season is only its first day here: no price of its own */}
          {values.kind !== 'season' && (
            <Field id="day-percentage" label={t('holidays.fields.percentage')} hint={t('holidays.fields.percentageHint')} error={errors.percentage}>
              <div className="relative">
                <input id="day-percentage" {...invalidProps('day-percentage', errors.percentage)} type="text" inputMode="numeric" value={values.percentage} onChange={set('percentage')} className={`${inputClass} pr-8`} />
                <span className={`pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm ${muted}`}>%</span>
              </div>
            </Field>
          )}
          <Field id="day-relevance" label={`${t('holidays.fields.relevance')}: ${values.relevance}`} hint={t('holidays.fields.relevanceHint')}>
            <input id="day-relevance" type="range" min="0" max="100" step="5" value={values.relevance} onChange={set('relevance')} className="h-10.5 w-full cursor-pointer accent-gold-300" />
          </Field>
        </div>

        <Field id="day-summary" label={t('holidays.fields.summary')}>
          <textarea id="day-summary" rows={3} value={values.summary} onChange={set('summary')} maxLength={2000} className={`${inputClass} resize-y`} />
        </Field>

        {error && <ErrorMessage error={error} />}
        <div className="flex flex-wrap items-center gap-3">
          {day && (
            <button type="button" onClick={remove} disabled={busy} className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition ${dangerClass}`}>
              <Trash2 className="size-4" />
              {t('common.delete')}
            </button>
          )}
          {day?.changed && (
            <button type="button" onClick={() => run(() => api.deleteById(`${KEY}/fixed`, { arg: day.key }))} disabled={busy} className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 ${muted}`}>
              <RotateCcw className="size-4" />
              {t('holidays.reset')}
            </button>
          )}
          <div className="ml-auto flex gap-3">
            <button type="button" onClick={onClose} disabled={busy} className={secondaryClass}>{t('users.cancel')}</button>
            <button type="submit" disabled={busy} className={buttonClass}>{busy ? t('settings.saving') : t('users.save')}</button>
          </div>
        </div>
      </form>
    </div>
  );
}

/**
 * The calendar of holidays and special days for the coming year, by month,
 * each with what a job costs on it. The social media planner uses it too.
 */
export default function HolidaysPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const { data: days, error } = useSWR(KEY, api.getAll);
  // { day } to change one, {} for a new one
  const [dialog, setDialog] = useState(null);
  const [actionError, setActionError] = useState(null);

  const changed = () => mutate((key) => key === KEY || isContextKey(key));

  const months = [];
  for (const day of days?.filter((one) => !one.hidden) ?? []) {
    const month = day.date.slice(0, 7);
    if (months.at(-1)?.month !== month) months.push({ month, days: [] });
    months.at(-1).days.push(day);
  }
  const removed = days?.filter((day) => day.hidden) ?? [];

  const restore = async (day) => {
    setActionError(null);
    try {
      const { title, summary, relevance, percentage } = day;
      await api.put(pathOf(day), { arg: { title, summary, relevance, percentage, hidden: false } });
      await changed();
    } catch (err) {
      setActionError(err);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <section className="flex min-h-18 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-card bg-white px-6 py-3 shadow-sm admin-dark:bg-neutral-800">
        <div>
          <h1 className="text-2xl font-bold">{t('holidays.title')}</h1>
          <p className={`text-sm ${muted}`}>{t('holidays.subtitle')}</p>
        </div>
        <button type="button" onClick={() => setDialog({})} className={addClass}>
          <Plus className="size-4" />
          {t('holidays.add')}
        </button>
      </section>

      <ErrorMessage error={error || actionError} />
      {!days && !error && <Loader />}

      {months.length > 0 && (
        <section className="flex flex-col gap-5 rounded-card bg-white px-6 py-5 shadow-sm admin-dark:bg-neutral-800">
          {months.map(({ month, days: list }) => (
            <div key={month}>
              <h2 className="mb-1 text-sm font-bold capitalize">{formatDay(`${month}-01`, i18n.language, { month: 'long', year: 'numeric' })}</h2>
              <ul className="-mx-3 flex flex-col">
                {list.map((day) => (
                  <li key={day.key}>
                    <button type="button" onClick={() => setDialog({ day })} className="flex w-full cursor-pointer items-start gap-3 rounded-item px-3 py-2 text-left transition hover:bg-neutral-50 admin-dark:hover:bg-white/5">
                      <span className={`w-14 shrink-0 text-sm tabular-nums ${muted}`}>{formatDay(day.date, i18n.language, { weekday: 'short', day: 'numeric' })}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{day.title}</span>
                          <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-600 admin-dark:bg-white/10 admin-dark:text-neutral-300">{t(`context.kinds.${day.kind}`)}</span>
                        </span>
                        {day.summary && <span className={`block text-sm ${muted}`}>{day.summary}</span>}
                      </span>
                      {day.kind !== 'season' && (
                        <span className={`w-14 shrink-0 text-right text-sm tabular-nums ${day.percentage === 100 ? muted : 'font-bold'}`} title={t('holidays.fields.percentage')}>
                          {day.percentage}%
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      {removed.length > 0 && (
        <section className="rounded-card bg-white px-6 py-5 shadow-sm admin-dark:bg-neutral-800">
          <h2 className="mb-2 text-sm font-bold">{t('holidays.removed')}</h2>
          <ul className="flex flex-wrap gap-2">
            {removed.map((day) => (
              <li key={day.key}>
                <button type="button" onClick={() => restore(day)} title={t('holidays.restore', { title: day.title })} className={`flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-200 px-3 py-1 text-sm transition hover:bg-neutral-100 admin-dark:border-neutral-700 admin-dark:hover:bg-white/10 ${muted}`}>
                  <RotateCcw className="size-3.5" />
                  {day.title}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {dialog && <DayDialog day={dialog.day} onClose={() => setDialog(null)} onChanged={changed} />}
    </div>
  );
}
