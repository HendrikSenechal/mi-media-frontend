import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';

/**
 * /opvolging/facturen: the invoices clients are late with. Still empty: which
 * ones are overdue will come from the accounting software's API.
 */
export default function OverdueInvoicesPage() {
  const { t } = useTranslation(ADMIN_NS);

  return (
    <div className="flex flex-col gap-3 p-4">
      <section className="flex min-h-18 items-center rounded-card bg-white px-6 py-3 shadow-sm admin-dark:bg-neutral-800">
        <h1 className="text-2xl font-bold">{t('overdueInvoices.title')}</h1>
      </section>
      <p className="rounded-card bg-white px-5 py-6 text-center text-sm text-neutral-500 shadow-sm admin-dark:bg-neutral-800 admin-dark:text-neutral-400">{t('overdueInvoices.empty')}</p>
    </div>
  );
}
