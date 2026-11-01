import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';

export default function ErrorMessage({ error }) {
  const { t } = useTranslation(ADMIN_NS);
  if (!error) return null;

  const message = typeof error === 'string'
    ? error
    : !error?.response && !navigator.onLine
      ? t('pwa.offlineSave')
      : error?.response?.data?.message || error?.message || t('common.error');

  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-200 admin-dark:border-red-900 bg-red-50 admin-dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 admin-dark:text-red-300" role="alert">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      {message}
    </div>
  );
}
