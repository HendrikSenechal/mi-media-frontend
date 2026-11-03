import { Receipt } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';

/** Werk > Kosten: still empty, for the costs to come. */
export default function CostsPage() {
  const { t } = useTranslation(ADMIN_NS);
  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <h1 className="text-2xl font-bold">{t('costs.title')}</h1>
        <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('costs.subtitle')}</p>
      </section>

      <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-neutral-300 admin-dark:border-neutral-600 p-8 text-center">
        <Receipt className="size-6 text-neutral-400" />
        <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('costs.empty')}</p>
      </div>
    </div>
  );
}
