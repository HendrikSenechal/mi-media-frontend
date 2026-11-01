import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthProvider } from './contexts/auth-context.jsx';
import { useAuth } from './contexts/auth.js';
import { ADMIN_LANGUAGES, ADMIN_NS, setAdminLanguage } from './i18n/index.js';
import { withLang } from './paths.js';
import { startWebappPwa } from './pwa.js';
import { applyMode, applyTheme, clearTheme, readCachedMode, readCachedTheme } from './theme.js';
import webIcon from '../assets/snap-web-icon.png';
import './theme.css';

// The login screen always has the standard look; the rest of the webapp
// follows the signed-in account's theme and colour mode (saved in the
// database), or the last ones used on this browser until the account loads
const isLoginPath = (pathname) => /^\/[^/]+\/login\/?$/.test(pathname);

function applyLook(onLogin, theme, mode) {
  if (onLogin) {
    clearTheme();
    return;
  }
  applyTheme(theme ?? readCachedTheme());
  applyMode(mode ?? readCachedMode());
}

function AccountTheme() {
  const { user } = useAuth();
  const onLogin = isLoginPath(useLocation().pathname);

  useEffect(() => {
    applyLook(onLogin, user?.theme, user?.colorMode);
  }, [onLogin, user?.theme, user?.colorMode]);

  return null;
}

// Shared parent of every admin route (/:lang/login, /:lang/dashboard...).
// Only these routes load the auth code and admin texts, so the public
// site's bundle stays the same.
export default function AdminRoot() {
  const { lang } = useParams();
  const { pathname, search } = useLocation();
  const supported = ADMIN_LANGUAGES.includes(lang);

  // The language comes from the URL, like on the rest of the site. Set it
  // before the first render, so the screen doesn't flash in another language.
  useState(() => supported && setAdminLanguage(lang));
  // Set before the first paint, so the screen doesn't flash in another
  // look; the site's own look comes back when leaving the webapp
  useState(() => applyLook(isLoginPath(pathname)));
  useEffect(() => clearTheme, []);
  // Installable and readable offline (only on app.mircophoto.com)
  useEffect(startWebappPwa, []);
  useEffect(() => {
    if (supported) setAdminLanguage(lang);
  }, [lang, supported]);

  const { t, i18n } = useTranslation(ADMIN_NS);

  useEffect(() => {
    document.title = t('title');
  }, [t, i18n.resolvedLanguage]);

  useEffect(() => {
    // The webapp's own icon in the browser tab; the site's comes back when
    // leaving the webapp
    const icon = document.querySelector('link[rel=\'icon\']');
    if (!icon) return undefined;
    const siteIcon = icon.getAttribute('href');
    icon.setAttribute('href', webIcon);
    return () => icon.setAttribute('href', siteIcon);
  }, []);

  useEffect(() => {
    // Keep the admin out of search engines
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);

    return () => robots.remove();
  }, []);

  // Unknown language segment (/de/login): same page in Dutch
  if (!supported) {
    return <Navigate replace to={`${withLang(pathname.replace(/^\/[^/]+/, ''), 'nl')}${search}`} />;
  }

  return (
    <AuthProvider>
      <AccountTheme />
      <Outlet />
    </AuthProvider>
  );
}
