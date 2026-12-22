import { useTranslation } from 'react-i18next';
import AddressSearch from './address-search.jsx';
import { ADMIN_NS } from '../i18n/index.js';

/**
 * Where someone leaves from for a job: picked from the address search, so
 * it comes with its coordinates (the route needs them). `value`:
 * { address, latitude, longitude }, address null when there's none.
 * One field: it shows the chosen address, typing searches another and
 * emptying it removes it.
 */
export default function HomeAddressField({ id, value, onChange, disabled }) {
  const { t } = useTranslation(ADMIN_NS);

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{t('users.address')}</label>
      <AddressSearch
        id={id}
        keepChoice
        initialQuery={value.address ?? ''}
        onSelect={(item) => onChange({ address: item.label, latitude: item.latitude, longitude: item.longitude })}
        onClear={() => onChange({ address: null, latitude: null, longitude: null })}
        disabled={disabled}
      />
      <p className="mt-1 text-xs text-neutral-500 admin-dark:text-neutral-400">{t('users.addressHint')}</p>
    </div>
  );
}
