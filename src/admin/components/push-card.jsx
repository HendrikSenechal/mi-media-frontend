import { useEffect, useState } from 'react';
import { BellOff, BellRing } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ErrorMessage from './error-message.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { disablePush, enablePush, pushState } from '../push.js';

/** Push messages on this phone or browser: on, off, or why they can't be. */
export default function PushCard() {
  const { t } = useTranslation(ADMIN_NS);
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    pushState().then(setState);
  }, []);

  const toggle = async () => {
    setBusy(true);
    setError(null);
    try {
      setState(await (state === 'on' ? disablePush() : enablePush()));
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {state === 'on' ? <BellRing className="mt-0.5 size-5 shrink-0 text-gold-200" /> : <BellOff className="mt-0.5 size-5 shrink-0 text-neutral-500 admin-dark:text-neutral-400" />}
          <div>
            <h2 className="text-lg font-bold">{t('notifications.push.title')}</h2>
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{state ? t(`notifications.push.states.${state}`) : '…'}</p>
          </div>
        </div>
        {(state === 'on' || state === 'off') && (
          <button
            type="button"
            onClick={toggle}
            disabled={busy}
            className={`flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold transition disabled:cursor-wait disabled:opacity-60 ${
              state === 'on'
                ? 'border border-neutral-200 font-medium hover:bg-neutral-100 admin-dark:border-neutral-700 admin-dark:hover:bg-white/10'
                : 'bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 text-(color:--admin-on-accent) hover:from-gold-200 hover:via-gold-300 hover:to-gold-400'
            }`}
          >
            {state === 'on' ? <BellOff className="size-4" /> : <BellRing className="size-4" />}
            {state === 'on' ? t('notifications.push.disable') : t('notifications.push.enable')}
          </button>
        )}
      </div>
      <ErrorMessage error={error} />
    </section>
  );
}
