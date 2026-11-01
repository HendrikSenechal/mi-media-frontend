import { useSyncExternalStore } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { applyUpdate, isUpdateReady, subscribeToUpdate } from '../pwa.js';

const subscribeToOnline = (listener) => {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
};

const useOnline =() => useSyncExternalStore(subscribeToOnline, () => navigator.onLine);

/** "You're offline" above the screen, and "new version" in a corner. */
export default function AppStatus() {
  const { t } = useTranslation(ADMIN_NS);
  const online = useOnline();
  const updateReady = useSyncExternalStore(subscribeToUpdate, isUpdateReady);

  return (
    <>
      {!online && (
        <div role="status" className="flex items-center gap-2 bg-amber-100 px-6 py-2 text-sm text-amber-900 admin-dark:bg-amber-950/60 admin-dark:text-amber-200">
          <WifiOff className="size-4 shrink-0" />
          <span>
            <strong className="font-semibold">{t('pwa.offline')}</strong> {t('pwa.offlineHint')}
          </span>
        </div>
      )}
      {updateReady && (
        <div role="status" className="fixed right-4 bottom-4 z-50 flex items-center gap-3 rounded-card bg-white admin-dark:bg-neutral-800 py-3 pr-3 pl-4 text-sm shadow-lg ring-1 ring-black/5">
          {t('pwa.updateReady')}
          <button type="button" onClick={applyUpdate} className="flex cursor-pointer items-center gap-1.5 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 font-semibold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400">
            <RefreshCw className="size-3.5" />
            {t('pwa.reload')}
          </button>
        </div>
      )}
    </>
  );
}
