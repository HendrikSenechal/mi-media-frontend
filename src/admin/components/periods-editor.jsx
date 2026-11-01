import { Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import LocationPicker from './location-picker.jsx';
import { addHours, newPeriod } from '../commissions.js';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 text-sm outline-none transition focus:border-gold-300';
const smallButton =
  'flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-3 py-1 text-xs font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60';

/**
 * The days or periods of an assignment: start and end (local date and time),
 * an optional label, and another location that day.
 */
export default function PeriodsEditor({ periods, onChange }) {
  const { t } = useTranslation(ADMIN_NS);

  const update = (index, changes) => onChange(periods.map((period, i) => (i === index ? { ...period, ...changes } : period)));
  const remove = (index) => onChange(periods.filter((_, i) => i !== index));
  const add = () => onChange([...periods, newPeriod(periods.at(-1))]);

  return (
    <div className="flex flex-col gap-3">
      {periods.map((period, index) => {
        const invalid = period.endAt && period.startAt && period.endAt <= period.startAt;
        return (
          <div key={index} className="flex flex-col gap-3 rounded-xl border border-neutral-200 admin-dark:border-neutral-700 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">{t('commissions.periodNumber', { number: index + 1 })}</p>
              {periods.length > 1 && (
                <button type="button" onClick={() => remove(index)} aria-label={t('commissions.removePeriod')} className="cursor-pointer rounded-full p-1 text-neutral-400 transition hover:bg-red-50 hover:text-red-600 admin-dark:hover:bg-red-950/40">
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold">{t('commissions.start')}</span>
                <input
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
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold">{t('commissions.end')}</span>
                <input type="datetime-local" value={period.endAt} onChange={(e) => update(index, { endAt: e.target.value })} className={`${inputClass} ${invalid ? 'border-red-500!' : ''}`} />
              </label>
            </div>
            {invalid && <p className="-mt-2 text-xs text-red-600 admin-dark:text-red-400">{t('commissions.errors.endBeforeStart')}</p>}
            <input value={period.label ?? ''} onChange={(e) => update(index, { label: e.target.value })} maxLength={255} placeholder={t('commissions.periodLabel')} aria-label={t('commissions.periodLabel')} className={inputClass} />
            <div>
              <p className="mb-1 text-xs font-semibold">{t('commissions.periodLocation')}</p>
              <LocationPicker
                compact
                value={period.location}
                onChange={(location) => update(index, { location, locationId: location?.id ?? null })}
                placeholder={t('commissions.sameLocation')}
              />
            </div>
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={add} className={smallButton}>
          <Plus className="size-3.5" />
          {t('commissions.addPeriod')}
        </button>
      </div>
    </div>
  );
}
