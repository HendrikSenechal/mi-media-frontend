import { useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { useAuth } from '../contexts/auth.js';
import { ADMIN_NS } from '../i18n/index.js';
import { invalidProps, isAmount, useFieldErrors } from '../validation.js';
import ErrorMessage from './error-message.jsx';
import Field from './field.jsx';
import Loader from './loader.jsx';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const selectClass =
  'w-full cursor-pointer rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-2 outline-none transition focus:border-gold-300';

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

// The price may stay empty (no price)
const settingsErrors = ({ price }) => (price.trim() && !isAmount(price) ? { price: 'baco.errors.price' } : {});

// 4.5 as "4,50" in Dutch
const priceText = (price, lang) => (price === null ? '' : lang === 'en' ? price.toFixed(2) : price.toFixed(2).replace('.', ','));

function SettingsForm({ settings }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [values, setValues] = useState({ resetHour: settings.resetHour, price: priceText(settings.price, i18n.language) });
  const { errors, check } = useFieldErrors(settingsErrors, values);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const set = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setSaved(false);
  };

  const save = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setBusy(true);
    setError(null);
    try {
      const price = values.price.trim() ? Number(values.price.trim().replace(',', '.')) : null;
      await api.put('baco/settings', { arg: { resetHour: Number(values.resetHour), price } });
      // The counter counts from the new hour, with the new price
      await mutate('baco');
      setSaved(true);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="baco-reset-hour" label={t('baco.resetHour')} hint={t('baco.resetHourHint')}>
          <select id="baco-reset-hour" value={values.resetHour} onChange={set('resetHour')} disabled={busy} className={selectClass}>
            {HOURS.map((hour) => (
              <option key={hour} value={hour}>{`${String(hour).padStart(2, '0')}:00`}</option>
            ))}
          </select>
        </Field>
        <Field id="baco-price" label={t('baco.price')} hint={t('baco.priceHint')} error={errors.price}>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-neutral-500 admin-dark:text-neutral-400">€</span>
            <input
              id="baco-price"
              {...invalidProps('baco-price', errors.price)}
              type="text"
              inputMode="decimal"
              value={values.price}
              onChange={set('price')}
              disabled={busy}
              placeholder="0,00"
              className={`${inputClass} pl-7`}
            />
          </div>
        </Field>
      </div>

      {error && <ErrorMessage error={error} />}

      <div className="flex items-center justify-end gap-3">
        {saved && <span className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('pages.texts.saved')}</span>}
        <button
          type="submit"
          disabled={busy}
          className="cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? t('settings.saving') : t('baco.save')}
        </button>
      </div>
    </form>
  );
}

/**
 * The Baco counter's settings (administrators only): the hour at which a new
 * day of Baco's starts, and what one costs on average.
 */
export default function BacoSettingsCard() {
  const { t } = useTranslation(ADMIN_NS);
  const { user } = useAuth();
  const admin = user?.role === 'ADMINISTRATOR';
  const { data, error } = useSWR(admin ? 'baco' : null, api.getById, { revalidateOnFocus: false });

  if (!admin) return null;

  return (
    <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <h2 className="text-lg font-bold">{t('baco.settingsTitle')}</h2>
      <p className="mb-5 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('baco.settingsSubtitle')}</p>

      {error && <ErrorMessage error={error} />}
      {!data && !error && <Loader />}
      {data && <SettingsForm settings={data} />}
    </section>
  );
}
