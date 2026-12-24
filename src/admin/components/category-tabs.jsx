import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { SCOPES } from '../commissions.js';

/** The tabs of a settings card: the general ones, then one per category. */
export default function CategoryTabs({ value, onChange, label }) {
  const { t } = useTranslation(ADMIN_NS);
  return (
    <div className="flex flex-wrap gap-1 border-b border-neutral-200 admin-dark:border-neutral-700" role="tablist" aria-label={label}>
      {SCOPES.map((scope) => (
        <button
          key={scope}
          type="button"
          role="tab"
          aria-selected={value === scope}
          onClick={() => onChange(scope)}
          className={`-mb-px cursor-pointer border-b-2 px-3 py-2 text-sm font-semibold transition ${
            value === scope
              ? 'border-neutral-900 text-neutral-900 admin-dark:border-white admin-dark:text-white'
              : 'border-transparent text-neutral-500 hover:text-neutral-900 admin-dark:text-neutral-400 admin-dark:hover:text-white'
          }`}
        >
          {scope === 'general' ? t('settings.general') : t(`commissions.categories.${scope}`)}
        </button>
      ))}
    </div>
  );
}
