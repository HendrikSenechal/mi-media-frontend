import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';

export default function Loader() {
  const { t } = useTranslation(ADMIN_NS);

  return (
    <div className="flex items-center justify-center p-10" role="status">
      <div className="size-9 animate-spin rounded-full border-4 border-gold-200/25 border-t-gold-300" />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  );
}
