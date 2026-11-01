import { lazy, Suspense, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { LoaderCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { ADMIN_NS } from '../i18n/index.js';
import LocationPicker, { NewLocation } from './location-picker.jsx';

// Leaflet only loads with this form
const LocationMap = lazy(() => import('./location-map.jsx'));

const isLocationsKey = (key) => typeof key === 'string' && key.startsWith('locations');

// A spot without a known address still keeps its coordinates
const coordinatesOnly = ({ latitude, longitude }) => ({
  label: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
  street: null,
  houseNumber: null,
  postalCode: null,
  city: null,
  country: 'BE',
  latitude,
  longitude,
});

// A name to start from: the street and number, or else the city
const suggestedName = (address) => [address.street, address.houseNumber].filter(Boolean).join(' ') || address.city || '';

/**
 * Where a commission happens: search the saved locations, or pick one on the
 * map. A click elsewhere on the map looks up that address to save as a new
 * location.
 */
export default function CommissionLocation({ value, onChange }) {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const { data: locations } = useSWR('locations', api.getAll);
  // A spot clicked on the map: { latitude, longitude, address, loading }
  const [draft, setDraft] = useState(null);

  const pick = async (point) => {
    setDraft({ ...point, address: null, loading: true });
    let address = null;
    try {
      const { data } = await api.axios.get('clients/address-reverse', { params: { lat: point.latitude, lon: point.longitude } });
      address = data || null;
    } catch {
      // Without the lookup the spot is still usable
    }
    // Only if no other spot was clicked meanwhile
    setDraft((current) =>
      current?.latitude === point.latitude && current?.longitude === point.longitude
        ? { ...point, address: address ?? coordinatesOnly(point), loading: false }
        : current,
    );
  };

  const choose = (location) => {
    setDraft(null);
    onChange(location);
  };

  return (
    <div className="flex h-full flex-col gap-3">
      {draft?.loading ? (
        <p className="flex items-center gap-2 rounded-item border border-neutral-200 admin-dark:border-neutral-700 px-3 py-2 text-sm text-neutral-500 admin-dark:text-neutral-400">
          <LoaderCircle className="size-4 animate-spin" />
          {t('commissions.lookingUpAddress')}
        </p>
      ) : draft ? (
        <NewLocation
          key={`${draft.latitude},${draft.longitude}`}
          initialName={suggestedName(draft.address)}
          initialAddress={draft.address}
          onCancel={() => setDraft(null)}
          onCreated={(created) => {
            choose(created);
            mutate(isLocationsKey);
          }}
        />
      ) : (
        <LocationPicker value={value} onChange={choose} />
      )}
      <p className="text-xs text-neutral-500 admin-dark:text-neutral-400">{t('commissions.mapHint')}</p>
      <Suspense fallback={<div className="h-80 flex-1 animate-pulse rounded-item bg-neutral-100 admin-dark:bg-neutral-900" />}>
        <LocationMap
          locations={locations}
          selected={value}
          draft={draft}
          onSelect={choose}
          onPick={pick}
          className="h-80 w-full flex-1 overflow-hidden rounded-item lg:min-h-96"
        />
      </Suspense>
    </div>
  );
}
