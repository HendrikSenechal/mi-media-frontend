import { useTranslation } from 'react-i18next';
import { MapPin, X } from 'lucide-react';
import AddressSearch from './address-search.jsx';
import { ADMIN_NS } from '../i18n/index.js';

/**
 * Where someone leaves from for a job: picked from the address search, so
 * it comes with its coordinates (the route needs them). `value`:
 * { address, latitude, longitude }, address null when there's none.
 */
export default function HomeAddressField({ id, value, onChange, disabled }) {
  const { t } = useTranslation(ADMIN_NS);

  return (
    <div>
      <p id={id} className="mb-1 text-sm font-semibold">{t('users.address')}</p>
      {value.address ? (
        <div className="mb-2 flex items-start gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-sm admin-dark:border-neutral-700">
          <MapPin className="mt-0.5 size-4 shrink-0 text-gold-300" />
          <span className="min-w-0 flex-1">{value.address}</span>
          <button
            type="button"
            onClick={() => onChange({ address: null, latitude: null, longitude: null })}
            disabled={disabled}
            aria-label={t('users.clearAddress')}
            title={t('users.clearAddress')}
            className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 admin-dark:text-neutral-400 admin-dark:hover:bg-white/10 admin-dark:hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : null}
      <AddressSearch onSelect={(item) => onChange({ address: item.label, latitude: item.latitude, longitude: item.longitude })} disabled={disabled} />
      <p className="mt-1 text-xs text-neutral-500 admin-dark:text-neutral-400">{t('users.addressHint')}</p>
    </div>
  );
}
