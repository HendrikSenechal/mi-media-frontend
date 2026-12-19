import { useState, useSyncExternalStore } from 'react';
import { Download, Share, Smartphone, SquarePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { canInstall, install, isInstalled, isIos, subscribeToInstall } from '../pwa.js';

/**
 * The webapp as an app on this phone or computer: a button where the browser
 * offers it, the steps on an iPhone (where push notifications need it).
 */
export default function InstallCard() {
  const { t } = useTranslation(ADMIN_NS);
  const offered = useSyncExternalStore(subscribeToInstall, canInstall);
  const [installed, setInstalled] = useState(isInstalled);
  const ios = isIos();

  const state = installed ? 'installed' : offered ? 'offered' : ios ? 'ios' : 'manual';

  return (
    <section className="flex flex-col gap-3 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Smartphone className={`mt-0.5 size-5 shrink-0 ${installed ? 'text-gold-200' : 'text-neutral-500 admin-dark:text-neutral-400'}`} />
          <div>
            <h2 className="text-lg font-bold">{t('install.title')}</h2>
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t(`install.states.${state}`)}</p>
          </div>
        </div>
        {state === 'offered' && (
          <button
            type="button"
            onClick={async () => setInstalled(await install())}
            className="flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400"
          >
            <Download className="size-4" />
            {t('install.button')}
          </button>
        )}
      </div>
      {state === 'ios' && (
        <ol className="ml-8 flex flex-col gap-1.5 text-sm">
          <li className="flex items-center gap-2">
            <span className="font-semibold">1.</span>
            {t('install.ios.share')}
            <Share className="size-4 shrink-0" aria-hidden="true" />
          </li>
          <li className="flex items-center gap-2">
            <span className="font-semibold">2.</span>
            {t('install.ios.add')}
            <SquarePlus className="size-4 shrink-0" aria-hidden="true" />
          </li>
          <li className="flex items-center gap-2">
            <span className="font-semibold">3.</span>
            {t('install.ios.open')}
          </li>
        </ol>
      )}
    </section>
  );
}
