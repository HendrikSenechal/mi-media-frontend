import { onAdminHost } from '../lib/admin-url.js';

// The webapp as an installable app that stays readable offline. Only on its
// own address (app.mircophoto.com): the public website on www shares this
// build, but gets no manifest and no service worker. The caching itself is
// set up in vite.config.js.

// Cache of API answers (vite.config.js); holds the signed-in account's data
export const API_CACHE = 'webapp-api';

const UPDATE_CHECK_MS = 60 * 60 * 1000;

let started = false;
let updateReady = false;
let updateServiceWorker = null;
const listeners = new Set();

function addToHead(tag, attributes) {
  const element = document.createElement(tag);
  Object.assign(element, attributes);
  document.head.appendChild(element);
}

/**
 * Links the manifest and registers the service worker (once, on the
 * webapp's address). `forPush`: in development too, where turning on push
 * notifications needs it.
 */
export function startWebappPwa(forPush = false) {
  if (started || !(onAdminHost() || (forPush && import.meta.env.DEV))) return;
  started = true;

  addToHead('link', { rel: 'manifest', href: '/manifest.webmanifest' });
  addToHead('link', { rel: 'apple-touch-icon', href: '/pwa/apple-touch-icon.png' });
  addToHead('meta', { name: 'theme-color', content: '#0a0a0a' });
  addToHead('meta', { name: 'mobile-web-app-capable', content: 'yes' });
  addToHead('meta', { name: 'apple-mobile-web-app-title', content: 'Snap' });

  if (!('serviceWorker' in navigator)) return;
  import('virtual:pwa-register').then(({ registerSW }) => {
    updateServiceWorker = registerSW({
      immediate: true,
      // A new version is downloaded: ask before reloading, so a form
      // that's being filled in isn't lost
      onNeedRefresh() {
        updateReady = true;
        listeners.forEach((listener) => listener());
      },
      // An installed app can stay open for days: look for updates hourly
      onRegisteredSW(_url, registration) {
        if (registration) setInterval(() => registration.update(), UPDATE_CHECK_MS);
      },
    });
  });
}

/** For useSyncExternalStore: whether a new version waits for a reload. */
export const subscribeToUpdate = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const isUpdateReady = () => updateReady;

/** Switches to the new version and reloads. */
export const applyUpdate = () => updateServiceWorker?.(true);

// Installing the app. Chrome and Edge (Android, computer) offer it with a
// prompt the page may show on a click; Safari on an iPhone has no prompt:
// there it's Share > Add to Home Screen, which push notifications need.
let installPrompt = null;
const installListeners = new Set();
const installChanged = () => installListeners.forEach((listener) => listener());
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
    installChanged();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    installChanged();
  });
}

/** Whether this is the installed app (opened from the home screen). */
export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/** An iPhone or iPad (an iPad says it's a Mac, but has touch). */
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** For useSyncExternalStore: whether the browser offers to install. */
export const subscribeToInstall = (listener) => {
  installListeners.add(listener);
  return () => installListeners.delete(listener);
};
export const canInstall = () => installPrompt !== null;

/** Shows the browser's install prompt; whether it was installed. */
export async function install() {
  if (!installPrompt) return false;
  const prompt = installPrompt;
  installPrompt = null;
  await prompt.prompt();
  const { outcome } = await prompt.userChoice;
  installChanged();
  return outcome === 'accepted';
}
