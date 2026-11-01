import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/auth.js';
import { ADMIN_NS } from '../i18n/index.js';
import ApiStatusCard from '../components/api-status-card.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useTranslation(ADMIN_NS);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="rounded-card bg-white admin-dark:bg-neutral-800 p-8 shadow-sm">
        <h1 className="text-2xl font-bold">
          {t('dashboard.welcome')}<span className="bg-gold-gradient-text bg-clip-text text-transparent">{user?.name}</span>
        </h1>
        <p className="mt-2 text-neutral-500 admin-dark:text-neutral-400">
          {t('dashboard.intro')}
        </p>
      </div>

      {/* Administrators only (the card checks) */}
      <ApiStatusCard />
    </div>
  );
}
