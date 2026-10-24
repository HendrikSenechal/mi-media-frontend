import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { ADMIN_NS } from '../i18n/index.js';

/**
 * A switch in a card's header that shows or hides that section on the
 * site. `field` is the section's visibility setting from the page's texts
 * (a "toggle" text: "hidden", or empty for shown). It saves right away, on
 * its own, apart from the card's texts and their save button.
 */
export default function VisibilityToggle({ page, field, onSaved }) {
  const { t } = useTranslation(ADMIN_NS);
  const saved = field.nl === 'hidden';
  // Shows the new state while it saves
  const [pending, setPending] = useState(null);
  const [error, setError] = useState(false);
  const hidden = pending ?? saved;
  const label = t(hidden ? 'pages.visibility.hidden' : 'pages.visibility.shown');

  const toggle = async () => {
    const next = !hidden;
    const value = next ? 'hidden' : '';
    setPending(next);
    setError(false);
    try {
      await api.put(`page-texts/${page}`, { arg: { texts: { [field.key]: { nl: value, en: value } } } });
      await onSaved?.();
    } catch {
      setError(true);
    } finally {
      setPending(null);
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={!hidden}
      onClick={toggle}
      disabled={pending !== null}
      title={t('pages.visibility.help')}
      className="flex cursor-pointer items-center gap-2 rounded-full text-xs font-medium text-neutral-500 admin-dark:text-neutral-400 disabled:cursor-wait"
    >
      <span className={error ? 'text-red-600 admin-dark:text-red-400' : ''}>{error ? t('pages.visibility.error') : label}</span>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          hidden ? 'bg-neutral-300 admin-dark:bg-neutral-600' : 'bg-gold-gradient'
        }`}
      >
        <span className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${hidden ? 'translate-x-0.5' : 'translate-x-4.5'}`} />
      </span>
    </button>
  );
}
