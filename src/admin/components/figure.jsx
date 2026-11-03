import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';

/**
 * A figure card (dashboard, Baco counter): a label with its icon, the value,
 * and a hint below it. `example`: marked as an example, not real figures.
 */
export default function Figure({ label, value, hint, Icon, example }) {
  const { t } = useTranslation(ADMIN_NS);
  return (
    <div className="flex flex-col gap-3 rounded-[1.5rem_0.375rem] bg-white admin-dark:bg-neutral-800 p-5 shadow-sm" title={example ? t('dashboard.figures.exampleHint') : undefined}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-neutral-500 admin-dark:text-neutral-400">{label}</span>
        <span className="flex size-9 items-center justify-center rounded-item bg-neutral-100 admin-dark:bg-white/10">
          <Icon className="size-4 text-neutral-600 admin-dark:text-neutral-300" />
        </span>
      </div>
      <div>
        <p className="text-2xl font-bold tabular-nums">{value}</p>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500 admin-dark:text-neutral-400">
          {example && (
            <span className="rounded-full border border-dashed border-neutral-300 admin-dark:border-neutral-600 px-2 py-0.5 font-semibold">
              {t('dashboard.figures.example')}
            </span>
          )}
          {hint}
        </p>
      </div>
    </div>
  );
}
