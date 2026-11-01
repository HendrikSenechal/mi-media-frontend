import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { MapPin, Plus, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { ADMIN_NS } from '../i18n/index.js';
import AddressSearch from './address-search.jsx';
import ErrorMessage from './error-message.jsx';
import { formatLocation } from '../commissions.js';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 text-sm outline-none transition focus:border-gold-300';
const smallButton =
  'flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-3 py-1 text-xs font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60';

/** A new location: its name and an address from the lookup (or a spot picked on a map). */
export function NewLocation({ initialName = '', initialAddress = null, onCreated, onCancel }) {
  const { t } = useTranslation(ADMIN_NS);
  const [name, setName] = useState(initialName);
  const [address, setAddress] = useState(initialAddress);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const save = async () => {
    if (!name.trim()) return setError(t('commissions.errors.locationName'));
    setSaving(true);
    setError(null);
    try {
      const created = await api.post('locations', {
        arg: {
          name: name.trim(),
          ...(address && {
            street: address.street,
            houseNumber: address.houseNumber,
            postalCode: address.postalCode,
            city: address.city,
            country: address.country,
            latitude: address.latitude,
            longitude: address.longitude,
          }),
        },
      });
      onCreated(created);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
    return undefined;
  };

  return (
    <div className="flex flex-col gap-2 rounded-item border border-neutral-200 admin-dark:border-neutral-700 p-3">
      <input value={name} onChange={(e) => setName(e.target.value)} autoFocus={Boolean(initialAddress)} placeholder={t('commissions.locationName')} aria-label={t('commissions.locationName')} className={inputClass} />
      {address ? (
        <p className="flex items-center gap-1.5 text-xs text-green-700 admin-dark:text-green-400">
          <MapPin className="size-3.5" />
          {address.label}
          <button type="button" onClick={() => setAddress(null)} aria-label={t('commissions.clear')} className="ml-1 cursor-pointer text-neutral-400 hover:text-neutral-700">
            <X className="size-3.5" />
          </button>
        </p>
      ) : (
        <AddressSearch onSelect={setAddress} />
      )}
      {error && <ErrorMessage error={error} />}
      <div className="flex gap-2">
        <button type="button" onClick={save} disabled={saving} className={smallButton}>
          {saving ? t('settings.saving') : t('commissions.saveLocation')}
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className={smallButton}>{t('clients.cancel')}</button>
      </div>
    </div>
  );
}

/**
 * Pick a saved location (venue) or add a new one. `value` is a location
 * object or null; `placeholder` explains what empty means (e.g. "same as
 * the assignment").
 */
export default function LocationPicker({ value, onChange, placeholder, compact = false }) {
  const { t } = useTranslation(ADMIN_NS);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: locations } = useSWR(query ? `locations?search=${encodeURIComponent(query)}` : null, api.getAll);

  if (value) {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-neutral-200 admin-dark:border-neutral-700 px-3 py-2 text-sm">
        <MapPin className="mt-0.5 size-4 shrink-0 text-neutral-400" />
        <span className="min-w-0 flex-1">{formatLocation(value)}</span>
        <button type="button" onClick={() => onChange(null)} aria-label={t('commissions.clear')} className="cursor-pointer text-neutral-400 transition hover:text-neutral-700 admin-dark:hover:text-white">
          <X className="size-4" />
        </button>
      </div>
    );
  }

  if (adding) {
    return (
      <NewLocation
        initialName={search}
        onCancel={() => setAdding(false)}
        onCreated={(created) => {
          setAdding(false);
          setSearch('');
          onChange(created);
        }}
      />
    );
  }

  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={placeholder ?? t('commissions.findLocation')}
            aria-label={t('commissions.findLocation')}
            className={`${inputClass} pl-9`}
          />
        </div>
        <button type="button" onClick={() => setAdding(true)} className={smallButton} title={t('commissions.newLocation')}>
          <Plus className="size-3.5" />
          {!compact && t('commissions.newLocation')}
        </button>
      </div>
      {query && locations && (
        <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-neutral-200 admin-dark:border-neutral-700 bg-white admin-dark:bg-neutral-800 py-1 shadow-lg">
          {locations.length === 0 && (
            <li>
              <button type="button" onClick={() => setAdding(true)} className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm hover:bg-neutral-100 admin-dark:hover:bg-white/10">
                <Plus className="size-4 text-neutral-400" />
                {t('commissions.createLocation', { name: search.trim() })}
              </button>
            </li>
          )}
          {locations.map((location) => (
            <li key={location.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(location);
                  setSearch('');
                }}
                className="flex w-full cursor-pointer items-start gap-2 px-3 py-2 text-left text-sm hover:bg-neutral-100 admin-dark:hover:bg-white/10"
              >
                <MapPin className="mt-0.5 size-4 shrink-0 text-neutral-400" />
                <span>{formatLocation(location)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
