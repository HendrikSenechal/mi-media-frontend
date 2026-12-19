import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { isIos } from '../pwa.js';
import { pushState } from '../push.js';

const DISMISSED = 'snap-push-nudge-dismissed';

/**
 * A reminder on Mijn opdrachten while this device gets no push
 * notifications (and could): to the account page, where they're turned on.
 * Hidden for good with its cross.
 */
export default function PushNudge() {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const [show, setShow] = useState(false);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(DISMISSED) === '1';
    } catch {
      // No storage: shown each time
    }
    if (dismissed) return;
    // Off, or an iPhone that first needs the app on its home screen
    pushState().then((state) => setShow(state === 'off' || (state === 'unsupported' && isIos())));
  }, []);

  if (!show) return null;
  const dismiss = () => {
    setShow(false);
    try {
      localStorage.setItem(DISMISSED, '1');
    } catch {
      // Hidden until the next visit
    }
  };

  return (
    <div className="flex items-center gap-3 rounded-card border border-gold-300/40 bg-gold-300/10 px-5 py-3 text-sm">
      <BellRing className="size-4 shrink-0 text-gold-300" />
      <p className="flex-1">
        {t('install.nudge')}{' '}
        <Link to={`${adminPath('/account')}#app`} className="font-semibold underline underline-offset-2">
          {t('install.nudgeLink')}
        </Link>
      </p>
      <button type="button" onClick={dismiss} aria-label={t('install.dismiss')} title={t('install.dismiss')} className="flex size-7 cursor-pointer items-center justify-center rounded-full transition hover:bg-black/5 admin-dark:hover:bg-white/10">
        <X className="size-4" />
      </button>
    </div>
  );
}
