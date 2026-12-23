import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';

/**
 * A figure card (dashboard, Baco counter): a label with its icon, the value,
 * and a hint below it. `tooltip`: more about it, on hover. `example`: marked as an example, not real figures.
 * `tone`: the icon box's colours, instead of grey. `compact`: tighter, on a
 * wide screen. `slim`: low, the icon beside the label and value (no hint).
 */
export default function Figure({ label, value, hint, tooltip, Icon, example, compact, slim, tone = 'bg-neutral-100 text-neutral-600 admin-dark:bg-white/10 admin-dark:text-neutral-300' }) {
  const { t } = useTranslation(ADMIN_NS);
  if (slim) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-[1.5rem_0.375rem] bg-white px-5 py-3 shadow-sm admin-dark:bg-neutral-800" title={tooltip}>
        <div className="min-w-0">
          <p className="text-sm font-medium text-neutral-500 admin-dark:text-neutral-400">{label}</p>
          <p className="text-xl font-bold tabular-nums">{value}</p>
        </div>
        <span className={`flex size-8 shrink-0 items-center justify-center rounded-item ${tone}`}>
          <Icon className="size-4" />
        </span>
      </div>
    );
  }
  return (
    <div className={`flex flex-col rounded-[1.5rem_0.375rem] bg-white admin-dark:bg-neutral-800 shadow-sm ${compact ? 'gap-3 p-5 lg:gap-1 lg:px-5 lg:py-4' : 'gap-3 p-5'}`} title={example ? t('dashboard.figures.exampleHint') : tooltip}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-neutral-500 admin-dark:text-neutral-400">{label}</span>
        <span className={`flex items-center justify-center rounded-item ${compact ? 'size-9 lg:size-8' : 'size-9'} ${tone}`}>
          <Icon className="size-4" />
        </span>
      </div>
      <div>
        <p className="text-2xl font-bold tabular-nums">{value}</p>
        {(example || hint) && (
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500 admin-dark:text-neutral-400">
            {example && (
              <span className="rounded-full border border-dashed border-neutral-300 admin-dark:border-neutral-600 px-2 py-0.5 font-semibold">
                {t('dashboard.figures.example')}
              </span>
            )}
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
