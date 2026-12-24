import { Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';

/**
 * The small mark after a value the agent filled in. `show` says whether the
 * value still is the agent's; without that there's nothing.
 */
export default function AutoMark({ show, className = 'ml-1.5' }) {
  const { t } = useTranslation(ADMIN_NS);
  if (!show) return null;
  return (
    <span role="img" aria-label={t('commissions.autoFilled')} title={t('commissions.autoFilled')} className={`inline-flex align-middle text-gold-300 ${className}`}>
      <Sparkles className="size-3" />
    </span>
  );
}
