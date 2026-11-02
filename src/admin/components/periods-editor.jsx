import { Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { errorId, invalidProps } from '../validation.js';
import { addHours, newPeriod } from '../commissions.js';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 text-sm outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const smallButton =
  'flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-3 py-1 text-xs font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60';

function PeriodError({ id, error }) {
  const { t } = useTranslation(ADMIN_NS);
  if (!error) return null;
  return <p id={errorId(id)} className="mt-1 text-xs text-red-600 admin-dark:text-red-400">{t(error)}</p>;
}

/**
 * The days or periods of an assignment: start and end (local date and time).
 * `errors` holds the form's errors: `periods`, and `start0`, `end0`...
 */
export default function PeriodsEditor({ periods, onChange, errors = {}, idPrefix = 'assignment' }) {
  const { t } = useTranslation(ADMIN_NS);

  const update = (index, changes) => onChange(periods.map((period, i) => (i === index ? { ...period, ...changes } : period)));
  const remove = (index) => onChange(periods.filter((_, i) => i !== index));
  const add = () => onChange([...periods, newPeriod(periods.at(-1))]);

  return (
    <div className="flex flex-col gap-3">
      {periods.map((period, index) => {
        // An end before its start shows at once, the rest when saving
        const startError = errors[`start${index}`];
        const endError = errors[`end${index}`] ?? (period.endAt && period.startAt && period.endAt <= period.startAt ? 'commissions.errors.endBeforeStart' : null);
        const startId = `${idPrefix}-start-${index}`;
        const endId = `${idPrefix}-end-${index}`;
        return (
          <div key={index} className="flex flex-col gap-3 rounded-item border border-neutral-200 admin-dark:border-neutral-700 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">{t('commissions.periodNumber', { number: index + 1 })}</p>
              {periods.length > 1 && (
                <button type="button" onClick={() => remove(index)} aria-label={t('commissions.removePeriod')} className="cursor-pointer rounded-full p-1 text-neutral-400 transition hover:bg-red-50 hover:text-red-600 admin-dark:hover:bg-red-950/40">
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={startId} className="mb-1 block text-xs font-semibold">{t('commissions.start')}</label>
                <input
                  id={startId}
                  {...invalidProps(startId, startError)}
                  type="datetime-local"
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
                <input id={endId} {...invalidProps(endId, endError)} type="datetime-local" value={period.endAt} onChange={(e) => update(index, { endAt: e.target.value })} className={inputClass} />
                <PeriodError id={endId} error={endError} />
              </div>
            </div>
          </div>
        );
      })}
      {errors.periods && <p className="text-sm text-red-600 admin-dark:text-red-400">{t(errors.periods)}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={add} className={smallButton}>
          <Plus className="size-3.5" />
          {t('commissions.addPeriod')}
        </button>
      </div>
    </div>
  );
}
