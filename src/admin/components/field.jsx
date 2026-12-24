import { CircleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { errorId } from '../validation.js';
import AutoMark from './auto-mark.jsx';

/**
 * A form field: label, the input (children), and a hint or, when it's wrong,
 * its error. `error` is a translation key, or [key, values].
 * With `auto` the value is still the one the agent filled in. The input itself
 * gets `aria-invalid` and `aria-describedby={errorId(id)}` from the form.
 */
export default function Field({ id, label, hint, error, auto = false, className = '', children }) {
  const { t } = useTranslation(ADMIN_NS);
  const [key, params] = Array.isArray(error) ? error : [error];

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
        <AutoMark show={auto} />
      </label>
      {children}
      {error ? (
        <p id={errorId(id)} className="mt-1 flex items-start gap-1 text-sm text-red-600 admin-dark:text-red-400">
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
          {t(key, params)}
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-neutral-500 admin-dark:text-neutral-400">{hint}</p>
      )}
    </div>
  );
}
