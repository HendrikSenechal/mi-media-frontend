import * as api from './api/index.js';
import { onAdminHost } from '../lib/admin-url.js';
import { startWebappPwa } from './pwa.js';

// Push notifications on this phone or browser: asked once, then the backend
// sends the user's notifications here (public/push-sw.js shows them). On an
// iPhone only from the app on the home screen.

/** Whether this browser can get push notifications from the webapp. */
export const pushSupported = () =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window &&
  (onAdminHost() || import.meta.env.DEV);

// The service worker, registered when it isn't yet (in development)
async function registration() {
  startWebappPwa(true);
  return navigator.serviceWorker.ready;
}

/** 'unsupported', 'denied' (blocked in the browser), 'on' or 'off'. */
export async function pushState() {
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const existing = await navigator.serviceWorker.getRegistration();
  const subscription = await existing?.pushManager.getSubscription();
  return subscription && Notification.permission === 'granted' ? 'on' : 'off';
}

// "BEl6..." (base64url) as the bytes the browser wants
function keyBytes(base64) {
  const padded = `${base64}${'='.repeat((4 - (base64.length % 4)) % 4)}`.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

/** Asks for permission and subscribes; returns the new state. */
export async function enablePush() {
  if (!pushSupported()) return 'unsupported';
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';
  const { publicKey } = await api.getById('notifications/push-key');
  if (!publicKey) throw new Error('Push is not set up on the server');
  const worker = await registration();
  const subscription =
    (await worker.pushManager.getSubscription()) ??
    (await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }));
  const { endpoint, keys } = subscription.toJSON();
  await api.post('notifications/push-subscriptions', { arg: { endpoint, keys } });
  return 'on';
}

/** No more push notifications here. */
export async function disablePush() {
  const existing = await navigator.serviceWorker.getRegistration();
  const subscription = await existing?.pushManager.getSubscription();
  if (subscription) {
    await api.post('notifications/push-subscriptions/remove', { arg: { endpoint: subscription.endpoint } });
    await subscription.unsubscribe();
  }
  return 'off';
}
