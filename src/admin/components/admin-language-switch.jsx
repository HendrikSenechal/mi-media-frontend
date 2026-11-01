import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import FlagIcon from '../../components/general/flag-icon.jsx';
import { ADMIN_LANGUAGES, ADMIN_NS, setAdminLanguage } from '../i18n/index.js';
import { withLang } from '../paths.js';

// Compact NL | EN toggle for the login screen and the admin's profile menu.
// Like the site's own switcher it swaps the /:lang segment of the URL, so you
// stay on the same page in the other language.
export default function AdminLanguageSwitch({ className = '' }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  const switchTo = (code) => {
    setAdminLanguage(code);
    navigate(`${withLang(pathname, code)}${search}`, { replace: true });
  };

  return (
    <div role="group" aria-label={t('language')} className={`flex rounded-item border border-neutral-200 admin-dark:border-neutral-700 bg-white admin-dark:bg-neutral-800 p-0.5 ${className}`}>
      {ADMIN_LANGUAGES.map((code) => {
        const active = i18n.resolvedLanguage === code;

        return (
          <button
            key={code}
            type="button"
            onClick={() => switchTo(code)}
            aria-pressed={active}
            lang={code}
            className={`flex cursor-pointer items-center gap-1.5 rounded-[0.625rem_0.1875rem] px-2.5 py-1 text-xs font-semibold uppercase transition ${
              active ? 'bg-neutral-900 text-white admin-dark:bg-neutral-100 admin-dark:text-neutral-900' : 'text-neutral-500 admin-dark:text-neutral-400 hover:text-neutral-900 admin-dark:hover:text-white'
            }`}
          >
            <FlagIcon lang={code} />
            {code}
          </button>
        );
      })}
    </div>
  );
}
