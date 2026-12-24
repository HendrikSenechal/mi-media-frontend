import { useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { useAuth } from '../contexts/auth.js';
import { ADMIN_NS } from '../i18n/index.js';
import { isAdministrator } from '../roles.js';
import { useUnsavedValues } from '../contexts/unsaved.js';
import { SCOPES, ASSIGNMENT_TYPE_ICONS, SKILLS } from '../commissions.js';
import { invalidProps, useFieldErrors } from '../validation.js';
import CategoryTabs from './category-tabs.jsx';
import ErrorMessage from './error-message.jsx';
import Loader from './loader.jsx';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';

const KEY = 'commissions/standard-rates';
// The amount per job covers the first `maxHours`; per hour is for those above
const PARTS = ['perJob', 'maxHours', 'perHour'];
const FIELDS = SCOPES.flatMap((scope) => SKILLS.flatMap((type) => PARTS.map((part) => ({ scope, type, part, key: `${scope}.${type}.${part}` }))));
const setOf = (rates, scope) => (scope === 'general' ? rates : rates.categories[scope]);

// Belgian amounts too: "95,50"
const amountOf = (value) => (value.trim() === '' ? null : Number(value.trim().replace(',', '.')));
const isAmount = (value) => amountOf(value) === null || /^\d{1,5}([.,]\d{1,2})?$/.test(value.trim());
const rateErrors = (values) =>
  Object.fromEntries(
    FIELDS.flatMap(({ scope, type, part, key }) => {
      const value = values[key];
      if (part !== 'maxHours') return isAmount(value) ? [] : [[key, 'standardRates.error']];
      if (value.trim() === '') return [];
      if (!isAmount(value) || amountOf(value) > 999) return [[key, 'standardRates.hoursError']];
      // Hours need the fixed price they belong to
      return values[`${scope}.${type}.perJob`].trim() === '' ? [[key, 'standardRates.hoursAlone']] : [];
    }),
  );

function RatesForm({ rates }) {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [values, setValues] = useState(() => Object.fromEntries(FIELDS.map(({ scope, type, part, key }) => [key, String(setOf(rates, scope)[type][part] ?? '')])));
  const { errors, check } = useFieldErrors(rateErrors, values);
  const { rebase } = useUnsavedValues(values);
  const [scope, setScope] = useState('general');
  const filled = (of, type) => PARTS.some((part) => values[`${of}.${type}.${part}`].trim() !== '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    // To the tab with the first mistake
    const wrong = Object.keys(rateErrors(values))[0];
    if (wrong) setScope(wrong.split('.')[0]);
    if (!check()) return;
    setBusy(true);
    setError(null);
    try {
      const ratesOf = (of) => Object.fromEntries(SKILLS.map((type) => [type, Object.fromEntries(PARTS.map((part) => [part, amountOf(values[`${of}.${type}.${part}`])]))]));
      const arg = { ...ratesOf('general'), categories: Object.fromEntries(SCOPES.slice(1).map((of) => [of, ratesOf(of)])) };
      await mutate(KEY, await api.put(KEY, { arg }), { revalidate: false });
      setSaved(true);
      rebase(() => values);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4">
      <CategoryTabs value={scope} onChange={setScope} label={t('standardRates.title')} />
      {scope !== 'general' && <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('standardRates.categoryHint')}</p>}
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-3">
        {SKILLS.map((type) => {
          const Icon = ASSIGNMENT_TYPE_ICONS[type];
          return (
            <fieldset key={type} className="grid min-w-0 grid-cols-2 content-start gap-3">
              <legend className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                <Icon className="size-4" />
                {t(`commissions.assignmentTypes.${type}`)}
              </legend>
              {PARTS.map((part) => {
                const key = `${scope}.${type}.${part}`;
                // What counts while the category has nothing of its own
                const general = scope !== 'general' && !filled(scope, type) ? values[`general.${type}.${part}`] : '';
                const id = `rate-${type}-${part}`;
                return (
                  <div key={part} className={part === 'perHour' ? 'col-span-2' : 'min-w-0'}>
                    <label htmlFor={id} className="mb-1 block text-xs text-neutral-500 admin-dark:text-neutral-400">{t(`standardRates.${part}`)}</label>
                    <div className="relative">
                      <span className={`pointer-events-none absolute inset-y-0 flex items-center text-sm text-neutral-500 admin-dark:text-neutral-400 ${part === 'maxHours' ? 'right-3' : 'left-3'}`}>{part === 'maxHours' ? t('standardRates.hours') : '€'}</span>
                      <input
                        id={id}
                        {...invalidProps(id, errors[key])}
                        type="text"
                        inputMode="decimal"
                        placeholder={general}
                        value={values[key]}
                        onChange={(e) => {
                          setValues((v) => ({ ...v, [key]: e.target.value }));
                          setSaved(false);
                        }}
                        disabled={busy}
                        className={`${inputClass} ${part === 'maxHours' ? 'pl-3 pr-11' : 'pl-8 pr-3'}`}
                      />
                    </div>
                    {errors[key] && <p id={`${id}-error`} className="mt-1 text-xs text-red-600 admin-dark:text-red-400">{t(errors[key])}</p>}
                  </div>
                );
              })}
            </fieldset>
          );
        })}
      </div>

      {error && <ErrorMessage error={error} />}

      <div className="flex items-center justify-end gap-3">
        {saved && <span className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('pages.texts.saved')}</span>}
        <button
          type="submit"
          disabled={busy}
          className="cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? t('settings.saving') : t('standardRates.save')}
        </button>
      </div>
    </form>
  );
}

/** What a job costs the client when there are no earlier ones to go by (administrators only). */
export default function StandardRatesCard() {
  const { t } = useTranslation(ADMIN_NS);
  const { user } = useAuth();
  const admin = isAdministrator(user?.role);
  const { data, error } = useSWR(admin ? KEY : null, api.getById, { revalidateOnFocus: false });

  if (!admin) return null;

  return (
    <section className="rounded-card bg-white p-6 shadow-sm admin-dark:bg-neutral-800">
      <h2 className="text-lg font-bold">{t('standardRates.title')}</h2>
      <p className="mb-5 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('standardRates.subtitle')}</p>

      {error && <ErrorMessage error={error} />}
      {!data && !error && <Loader />}
      {data && <RatesForm rates={data} />}
    </section>
  );
}
