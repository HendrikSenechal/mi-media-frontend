import { useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { useAuth } from '../contexts/auth.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useUnsavedValues } from '../contexts/unsaved.js';
import { SCOPES, ASSIGNMENT_TYPE_ICONS } from '../commissions.js';
import { invalidProps, useFieldErrors } from '../validation.js';
import CategoryTabs from './category-tabs.jsx';
import ErrorMessage from './error-message.jsx';
import Field from './field.jsx';
import Loader from './loader.jsx';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';

// From the shortest term to the longest
const TYPES = ['photo', 'clips', 'video'];

const FIELDS = SCOPES.flatMap((scope) => TYPES.map((type) => ({ scope, type, key: `${scope}.${type}` })));
const setOf = (terms, scope) => (scope === 'general' ? terms : terms.categories[scope]);

const isDays = (value) => /^\d{1,3}$/.test(value.trim()) && Number(value) <= 365;
// A category may leave them empty: then the general term counts
const termErrors = (values) =>
  Object.fromEntries(FIELDS.filter(({ scope, key }) => !isDays(values[key]) && (scope === 'general' || values[key].trim() !== '')).map(({ key }) => [key, 'deliveries.terms.error']));
const isDeliveryKey = (key) => typeof key === 'string' && key.startsWith('commissions/deliver');

function TermsForm({ terms }) {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [values, setValues] = useState(() => Object.fromEntries(FIELDS.map(({ scope, type, key }) => [key, String(setOf(terms, scope)[type] ?? '')])));
  const { errors, check } = useFieldErrors(termErrors, values);
  const { rebase } = useUnsavedValues(values);
  const [scope, setScope] = useState('general');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    // To the tab with the first mistake
    const wrong = Object.keys(termErrors(values))[0];
    if (wrong) setScope(wrong.split('.')[0]);
    if (!check()) return;
    setBusy(true);
    setError(null);
    try {
      const termsOf = (of) => Object.fromEntries(TYPES.map((type) => [type, values[`${of}.${type}`].trim() === '' ? null : Number(values[`${of}.${type}`])]));
      await api.put('commissions/delivery-terms', { arg: { ...termsOf('general'), categories: Object.fromEntries(SCOPES.slice(1).map((of) => [of, termsOf(of)])) } });
      // The deliveries are due on other days now
      await mutate(isDeliveryKey);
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
      <CategoryTabs value={scope} onChange={setScope} label={t('deliveries.terms.title')} />
      {scope !== 'general' && <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('deliveries.terms.categoryHint')}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        {TYPES.map((type) => {
          const Icon = ASSIGNMENT_TYPE_ICONS[type];
          const id = `delivery-term-${type}`;
          const key = `${scope}.${type}`;
          return (
            <Field
              key={type}
              id={id}
              label={<span className="inline-flex items-center gap-1.5"><Icon className="size-4" />{t(`commissions.assignmentTypes.${type}`)}</span>}
              error={errors[key]}
            >
              <div className="relative">
                <input
                  id={id}
                  {...invalidProps(id, errors[key])}
                  type="text"
                  inputMode="numeric"
                  placeholder={scope === 'general' ? undefined : values[`general.${type}`]}
                  value={values[key]}
                  onChange={(e) => {
                    setValues((v) => ({ ...v, [key]: e.target.value }));
                    setSaved(false);
                  }}
                  disabled={busy}
                  className={`${inputClass} pr-16`}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-neutral-500 admin-dark:text-neutral-400">{t('deliveries.terms.days')}</span>
              </div>
            </Field>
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
          {busy ? t('settings.saving') : t('deliveries.terms.save')}
        </button>
      </div>
    </form>
  );
}

/** How many days after its last day a job is to be delivered, per kind of work (administrators only). */
export default function DeliveryTermsCard() {
  const { t } = useTranslation(ADMIN_NS);
  const { user } = useAuth();
  const admin = user?.role === 'ADMINISTRATOR';
  const { data, error } = useSWR(admin ? 'commissions/delivery-terms' : null, api.getById, { revalidateOnFocus: false });

  if (!admin) return null;

  return (
    <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <h2 className="text-lg font-bold">{t('deliveries.terms.title')}</h2>
      <p className="mb-5 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('deliveries.terms.subtitle')}</p>

      {error && <ErrorMessage error={error} />}
      {!data && !error && <Loader />}
      {data && <TermsForm terms={data} />}
    </section>
  );
}
