import { useState } from 'react';
import { Plus, Repeat, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { errorId, invalidProps } from '../validation.js';
import { MAX_REPEATS, REPEATS, addDays, addHours, newPeriod, repeatPeriod } from '../commissions.js';
import Select from './select.jsx';
import DateInput from './date-input.jsx';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 text-sm outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const smallButton =
  'flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-3 py-1 text-xs font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-default disabled:opacity-50';
// Shown on hover or focus, always on a touch screen
const onHover = 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100';

function PeriodError({ id, error }) {
  const { t } = useTranslation(ADMIN_NS);
  if (!error) return null;
  return <p id={errorId(id)} className="mt-1 text-xs text-red-600 admin-dark:text-red-400">{t(error)}</p>;
}

// "di 13/01": a copy's day, short
const shortDay = (value, lang) => {
  const date = new Date(value);
  const weekday = date.toLocaleDateString(lang, { weekday: 'short' }).replace(/\.$/, '');
  return `${weekday} ${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
};

// The day a repeat runs to at first: a week of days, or a month of weeks
const defaultUntil = (period, repeat) => addDays(period.startAt, repeat === 'daily' || repeat === 'weekdays' ? 6 : 28).slice(0, 10);

/**
 * Repeating one day or period, as in Google Calendar: every day, every
 * weekday, every weekend day, every week or every other week, up to and including a day. It
 * shows the days it adds before adding them.
 */
function RepeatPanel({ period, periods, idPrefix, onAdd, onClose }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const lang = i18n.language;
  const [repeat, setRepeat] = useState('weekly');
  const [until, setUntil] = useState(() => defaultUntil(period, 'weekly'));
  const copies = repeatPeriod(period, repeat, until, periods);
  const weekday = new Date(period.startAt).toLocaleDateString(lang, { weekday: 'long' });
  const shown = copies.slice(0, 8);

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-neutral-50 p-3 admin-dark:bg-white/5">
      <div className="grid gap-3">
        <div>
          <label htmlFor={`${idPrefix}-repeat`} className="mb-1 block text-xs font-semibold">{t('commissions.repeat.how')}</label>
          <Select
            id={`${idPrefix}-repeat`}
            value={repeat}
            onChange={(value) => {
              setRepeat(value);
              setUntil(defaultUntil(period, value));
            }}
            options={REPEATS.map((value) => ({ value, label: t(`commissions.repeat.${value}`, { weekday }) }))}
          />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-until`} className="mb-1 block text-xs font-semibold">{t('commissions.repeat.until')}</label>
          <DateInput id={`${idPrefix}-until`} required min={period.startAt.slice(0, 10)} value={until} onChange={(e) => setUntil(e.target.value)} className={inputClass} />
        </div>
      </div>
      <p className="text-xs text-neutral-600 admin-dark:text-neutral-300">
        {copies.length
          ? `${t('commissions.repeat.adds', { count: copies.length })} ${shown.map((copy) => shortDay(copy.startAt, lang)).join(', ')}${copies.length > shown.length ? ` ${t('commissions.repeat.more', { count: copies.length - shown.length })}` : ''}`
          : t('commissions.repeat.none')}
        {copies.length === MAX_REPEATS && <span className="block text-amber-700 admin-dark:text-amber-300">{t('commissions.repeat.max', { count: MAX_REPEATS })}</span>}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className={smallButton}>
          {t('commissions.repeat.cancel')}
        </button>
        <button type="button" disabled={!copies.length} onClick={() => onAdd(copies)} className={`${smallButton} border-transparent bg-neutral-900 text-white hover:bg-neutral-700 admin-dark:bg-white admin-dark:text-neutral-900 admin-dark:hover:bg-neutral-200`}>
          <Repeat className="size-3.5" />
          {t('commissions.repeat.add', { count: copies.length })}
        </button>
      </div>
    </div>
  );
}

/**
 * The days or periods of an assignment: start and end (local date and time),
 * two by two on a wide screen. Each one can be repeated. `errors` holds the
 * form's errors: `periods`, and `start0`, `end0`...
 */
export default function PeriodsEditor({ periods, onChange, errors = {}, idPrefix = 'assignment' }) {
  const { t } = useTranslation(ADMIN_NS);
  // The one whose repeat panel is open
  const [repeating, setRepeating] = useState(null);

  const update = (index, changes) => onChange(periods.map((period, i) => (i === index ? { ...period, ...changes } : period)));
  const remove = (index) => {
    setRepeating(null);
    onChange(periods.filter((_, i) => i !== index));
  };
  const add = () => onChange([...periods, newPeriod(periods.at(-1))]);
  // The copies join the others, all in order of their start
  const addCopies = (copies) => {
    setRepeating(null);
    onChange([...periods, ...copies].sort((a, b) => (a.startAt || '').localeCompare(b.startAt || '')));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 xl:grid-cols-2">
        {periods.map((period, index) => {
          // An end before its start shows at once, the rest when saving
          const startError = errors[`start${index}`];
          const endError = errors[`end${index}`] ?? (period.endAt && period.startAt && period.endAt <= period.startAt ? 'commissions.errors.endBeforeStart' : null);
          const startId = `${idPrefix}-start-${index}`;
          const endId = `${idPrefix}-end-${index}`;
          const canRepeat = Boolean(period.startAt && period.endAt && period.endAt > period.startAt);
          return (
            <div key={index} className="group flex flex-col gap-3 rounded-item border border-neutral-200 admin-dark:border-neutral-700 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">{t('commissions.periodNumber', { number: index + 1 })}</p>
                <div className="flex items-center gap-1">
                  {canRepeat && repeating !== index && (
                    <button type="button" onClick={() => setRepeating(index)} className={`${smallButton} ${onHover}`}>
                      <Repeat className="size-3.5" />
                      {t('commissions.repeat.button')}
                    </button>
                  )}
                  {periods.length > 1 && (
                    <button type="button" onClick={() => remove(index)} aria-label={t('commissions.removePeriod')} className="cursor-pointer rounded-full p-1 text-neutral-400 transition hover:bg-red-50 hover:text-red-600 admin-dark:hover:bg-red-950/40">
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={startId} className="mb-1 block text-xs font-semibold">{t('commissions.start')}</label>
                  <DateInput
                    id={startId}
                    {...invalidProps(startId, startError)}
                    withTime
                    required
                    value={period.startAt}
                    onChange={(e) => {
                      const startAt = e.target.value;
                      // Keep the end after the start: move it along
                      const endAt = period.endAt && period.endAt > startAt ? period.endAt : startAt && addHours(startAt, 4);
                      update(index, { startAt, endAt });
                    }}
                    className={inputClass}
                  />
                  <PeriodError id={startId} error={startError} />
                </div>
                <div>
                  <label htmlFor={endId} className="mb-1 block text-xs font-semibold">{t('commissions.end')}</label>
                  <DateInput id={endId} {...invalidProps(endId, endError)} withTime required value={period.endAt} onChange={(e) => update(index, { endAt: e.target.value })} className={inputClass} />
                  <PeriodError id={endId} error={endError} />
                </div>
              </div>
              {repeating === index && canRepeat && <RepeatPanel period={period} periods={periods} idPrefix={`${idPrefix}-${index}`} onAdd={addCopies} onClose={() => setRepeating(null)} />}
            </div>
          );
        })}
        {/* In the free spot next to a last one on the left, else on a line of its own */}
        <button type="button" onClick={add} className={`${smallButton} self-center justify-self-start`}>
          <Plus className="size-3.5" />
          {t('commissions.addPeriod')}
        </button>
      </div>
      {errors.periods && <p className="text-sm text-red-600 admin-dark:text-red-400">{t(errors.periods)}</p>}
    </div>
  );
}
