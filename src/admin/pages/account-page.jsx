import { useEffect, useRef, useState } from 'react';
import { useSWRConfig } from 'swr';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { useAuth } from '../contexts/auth.js';
import ErrorMessage from '../components/error-message.jsx';
import AccountSettings from '../components/account-settings.jsx';
import CalendarFeeds from '../components/calendar-feeds.jsx';
import PushCard from '../components/push-card.jsx';
import InstallCard from '../components/install-card.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { MODES, THEMES, applyMode, applyTheme, readCachedMode, readCachedTheme } from '../theme.js';

const MODE_ICONS = { light: Sun, dark: Moon, system: Monitor };

// A miniature of the webapp in the theme's colours; its background follows
// the colour mode that's on, so it shows the combination you'd get
function ThemePreview({ theme }) {
  const gradient = `linear-gradient(to right, ${theme.swatches.join(', ')})`;

  return (
    <div className="flex h-24 overflow-hidden rounded-lg border border-neutral-200 admin-dark:border-neutral-700" aria-hidden="true">
      <div className="flex w-1/4 flex-col gap-1.5 bg-neutral-950 p-2">
        <span className="h-2 rounded-sm" style={{ background: gradient }} />
        <span className="h-2 rounded-sm bg-white/20" />
        <span className="h-2 rounded-sm bg-white/20" />
      </div>
      <div className="flex flex-1 flex-col gap-2 bg-neutral-100 admin-dark:bg-neutral-900 p-2">
        <span className="h-3 rounded-sm bg-white admin-dark:bg-neutral-800" />
        <div className="flex flex-1 items-end justify-end rounded-sm bg-white admin-dark:bg-neutral-800 p-1.5">
          <span className="h-3 w-12 rounded-full" style={{ background: gradient }} />
        </div>
      </div>
    </div>
  );
}

function CheckBadge() {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-gold-gradient text-(color:--admin-on-accent)">
      <Check className="size-4" />
    </span>
  );
}

const optionClass = (active) => `cursor-pointer rounded-item border-2 text-left transition disabled:cursor-wait ${
  active ? 'border-gold-300' : 'border-neutral-200 admin-dark:border-neutral-700 hover:border-neutral-300 admin-dark:hover:border-neutral-500'
}`;

/** /account: your own details, password and how the webapp looks for you. */
/** The app on this device and its push notifications; #app scrolls here (from Mijn opdrachten). */
function AppSection() {
  const ref = useRef(null);
  useEffect(() => {
    if (window.location.hash !== '#app') return undefined;
    const go = () => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    go();
    // Again once what's above it (the calendar links, the map) has loaded
    const later = setTimeout(go, 800);
    return () => clearTimeout(later);
  }, []);
  return (
    <section id="app" ref={ref} className="flex scroll-mt-4 flex-col gap-6 divide-y divide-neutral-200 rounded-card bg-white p-6 shadow-sm admin-dark:divide-neutral-700 admin-dark:bg-neutral-800 [&>*:not(:first-child)]:pt-6">
      <InstallCard />
      <PushCard />
    </section>
  );
}

export default function AccountPage() {
  const { t } = useTranslation(ADMIN_NS);
  const { user } = useAuth();
  const { mutate } = useSWRConfig();
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState(null);
  const currentTheme = user?.theme ?? readCachedTheme();
  const currentMode = user?.colorMode ?? readCachedMode();

  // Shows the choice straight away, saves it with the account, and goes back
  // to the previous one if saving fails
  const save = async (field, value, current, apply) => {
    if (value === current || saving) return;

    setError(null);
    setSaving(`${field}:${value}`);
    apply(value);

    try {
      const updated = await api.patch('users', { arg: { id: 'me/settings', [field]: value } });
      await mutate('users/me', updated, { revalidate: false });
    } catch (err) {
      apply(current);
      setError(err);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <AccountSettings user={user} />

      {/* Clients have no jobs */}
      {user && user.role !== 'CLIENT' && <CalendarFeeds />}

      {/* The app and its notifications are for the team, on this device */}
      {user && user.role !== 'CLIENT' && <AppSection />}

      {error && <ErrorMessage error={error} />}

      {/* How the webapp looks for you: the theme, then light or dark */}
      <section className="flex flex-col gap-6 divide-y divide-neutral-200 rounded-card bg-white p-6 shadow-sm admin-dark:divide-neutral-700 admin-dark:bg-neutral-800">
        <div>
          <h2 className="text-lg font-bold">{t('settings.theme')}</h2>
          <p className="mb-5 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('settings.themeHelp')}</p>

          <div role="radiogroup" aria-label={t('settings.theme')} className="grid gap-4 sm:grid-cols-[repeat(auto-fill,minmax(16rem,1fr))]">
            {THEMES.map((theme) => {
              const active = theme.id === currentTheme;

              return (
                <button
                  key={theme.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => save('theme', theme.id, currentTheme, applyTheme)}
                  disabled={Boolean(saving)}
                  className={`flex flex-col gap-3 p-3 ${optionClass(active)}`}
                >
                  <ThemePreview theme={theme} />
                  <span className="flex items-center justify-between gap-2">
                    <span>
                      <span className="block font-semibold">{t(`settings.themes.${theme.id}.name`)}</span>
                      <span className="block text-sm text-neutral-500 admin-dark:text-neutral-400">{t(`settings.themes.${theme.id}.description`)}</span>
                    </span>
                    {active && <CheckBadge />}
                  </span>
                  {saving === `theme:${theme.id}` && <span className="text-xs text-neutral-500 admin-dark:text-neutral-400">{t('settings.saving')}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-6">
          <h2 className="text-lg font-bold">{t('settings.mode')}</h2>
          <p className="mb-5 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('settings.modeHelp')}</p>

          <div role="radiogroup" aria-label={t('settings.mode')} className="grid gap-4 sm:grid-cols-3">
            {MODES.map((mode) => {
              const active = mode === currentMode;
              const Icon = MODE_ICONS[mode];

              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => save('colorMode', mode, currentMode, applyMode)}
                  disabled={Boolean(saving)}
                  className={`flex items-center justify-between gap-3 px-4 py-3 ${optionClass(active)}`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="size-5 text-neutral-500 admin-dark:text-neutral-400" />
                    <span>
                      <span className="block font-semibold">{t(`settings.modes.${mode}.name`)}</span>
                      <span className="block text-sm text-neutral-500 admin-dark:text-neutral-400">{t(`settings.modes.${mode}.description`)}</span>
                    </span>
                  </span>
                  {active && <CheckBadge />}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
