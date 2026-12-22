import { useEffect, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { Globe, LoaderCircle, MapPin, Plus, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { ADMIN_NS } from '../i18n/index.js';
import AddressSearch from './address-search.jsx';
import ErrorMessage from './error-message.jsx';
import { formatLocation } from '../commissions.js';
import { mapsAvailable, placeAsLocation, searchPlaces } from '../google-maps.js';
import { GREEN_TEXT } from '../tones.js';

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
        <p className={`flex items-center gap-1.5 text-xs ${GREEN_TEXT}`}>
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

// Google places need a few letters
const PLACES_FROM = 3;

/** Google Maps places for `query` (none without a key or when it fails): { places, failed }. */
function usePlaces(query, language) {
  const [state, setState] = useState({ query: '', places: [], failed: false });
  useEffect(() => {
    if (!mapsAvailable() || query.length < PLACES_FROM) return undefined;
    let cancelled = false;
    searchPlaces(query, language)
      .then((places) => !cancelled && setState({ query, places, failed: false }))
      .catch(() => !cancelled && setState({ query, places: [], failed: true }));
    return () => {
      cancelled = true;
    };
  }, [query, language]);
  return state.query === query ? state : { places: [], failed: false, loading: mapsAvailable() && query.length >= PLACES_FROM };
}

const rowClass = 'flex w-full cursor-pointer items-start gap-2 px-3 py-2 text-left text-sm hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-wait disabled:opacity-60';
const headingClass = 'px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 admin-dark:text-neutral-400';

/**
 * Pick a saved location (venue), a place from Google Maps (saved as a
 * location with its address and coordinates, or the saved one when it was
 * picked before) or add a new one by hand. `value` is a location object or
 * null; `placeholder` explains what empty means (e.g. "same as the
 * assignment"); `initialSearch` is in the field from the
 * start, searched once it's clicked.
 */
export default function LocationPicker({ value, onChange, placeholder, compact = false, initialSearch = '' }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [search, setSearch] = useState(initialSearch);
  // The list opens once someone is in the field, not for what's in it already
  const [touched, setTouched] = useState(false);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [picking, setPicking] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: locations } = useSWR(touched && query ? `locations?search=${encodeURIComponent(query)}` : null, api.getAll);
  const { places, loading: placesLoading } = usePlaces(touched ? query : '', i18n.language);
  // A place saved already shows once, as the saved location
  const savedPlaces = new Set((locations ?? []).map((location) => location.googlePlaceId).filter(Boolean));
  const newPlaces = places.filter((place) => !savedPlaces.has(place.placeId));

  const pick = (location) => {
    onChange(location);
    setSearch('');
    setQuery('');
  };

  // A Google place: its details, saved as a location (or the saved one)
  const pickPlace = async (place) => {
    setPicking(place.placeId);
    setError(null);
    try {
      const created = await api.post('locations', { arg: await placeAsLocation(place.placeId, i18n.language) });
      await mutate((key) => typeof key === 'string' && key.startsWith('locations'));
      pick(created);
    } catch (err) {
      setError(err);
    } finally {
      setPicking(null);
    }
  };

  if (value) {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-neutral-300 admin-dark:border-neutral-600 px-3 py-2 text-sm">
        <MapPin className="mt-0.5 size-4 shrink-0 text-neutral-400" />
        <span className="min-w-0 flex-1">{formatLocation(value)}</span>
        <button
          type="button"
          onClick={() => {
            setSearch('');
            onChange(null);
          }}
          aria-label={t('commissions.clear')}
          className="cursor-pointer text-neutral-400 transition hover:text-neutral-700 admin-dark:hover:text-white"
        >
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
          pick(created);
        }}
      />
    );
  }

  const showList = touched && query && locations;
  const nothing = showList && locations.length === 0 && newPlaces.length === 0 && !placesLoading;

  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onFocus={() => setTouched(true)}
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
      {error && <ErrorMessage error={error} />}
      {showList && (
        <ul className="absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-lg border border-neutral-200 admin-dark:border-neutral-700 bg-white admin-dark:bg-neutral-800 py-1 shadow-lg">
          {locations.length > 0 && <li className={headingClass}>{t('commissions.savedLocations')}</li>}
          {locations.map((location) => (
            <li key={location.id}>
              <button type="button" onClick={() => pick(location)} className={rowClass}>
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold-300" />
                <span>{formatLocation(location)}</span>
              </button>
            </li>
          ))}

          {(newPlaces.length > 0 || placesLoading) && (
            <li className={`${headingClass} flex items-center gap-1.5`}>
              {t('commissions.googlePlaces')}
              {placesLoading && <LoaderCircle className="size-3 animate-spin" />}
            </li>
          )}
          {newPlaces.map((place) => (
            <li key={place.placeId}>
              <button type="button" onClick={() => pickPlace(place)} disabled={picking !== null} className={rowClass}>
                {picking === place.placeId ? <LoaderCircle className="mt-0.5 size-4 shrink-0 animate-spin text-neutral-400" /> : <Globe className="mt-0.5 size-4 shrink-0 text-neutral-400" />}
                <span className="min-w-0">
                  <span className="block font-medium">{place.name}</span>
                  {place.detail && <span className="block text-xs text-neutral-500 admin-dark:text-neutral-400">{place.detail}</span>}
                </span>
              </button>
            </li>
          ))}

          {(nothing || locations.length === 0) && (
            <li className={nothing ? '' : 'border-t border-neutral-100 admin-dark:border-white/5'}>
              <button type="button" onClick={() => setAdding(true)} className={rowClass}>
                <Plus className="mt-0.5 size-4 shrink-0 text-neutral-400" />
                {t('commissions.createLocation', { name: search.trim() })}
              </button>
            </li>
          )}
          {newPlaces.length > 0 && <li className="px-3 pt-1 text-right text-[10px] text-neutral-400">{t('commissions.poweredByGoogle')}</li>}
        </ul>
      )}
    </div>
  );
}
