import { useTranslation } from 'react-i18next';
import ApiStatusCard from '../components/api-status-card.jsx';
import AiStyleCard from '../components/ai-style-card.jsx';
import BacoSettingsCard from '../components/baco-settings-card.jsx';
import DeliveryTermsCard from '../components/delivery-terms-card.jsx';
import StandardRatesCard from '../components/standard-rates-card.jsx';
import { ADMIN_NS } from '../i18n/index.js';

/** /instellingen: settings for the whole webapp (administrators). Your own ones are on /account. */
export default function SettingsPage() {
  const { t } = useTranslation(ADMIN_NS);

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex min-h-18 flex-col justify-center rounded-card bg-white admin-dark:bg-neutral-800 px-6 py-3 shadow-sm">
        <h1 className="text-2xl font-bold">{t('settings.title')}</h1>
        <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('settings.subtitle')}</p>
      </div>

      <ApiStatusCard />
      <StandardRatesCard />
      <DeliveryTermsCard />
      <AiStyleCard />
      <BacoSettingsCard />
    </div>
  );
}
