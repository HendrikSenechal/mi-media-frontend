import { useSyncExternalStore } from 'react';

// Meldingen. For now example notifications only: nothing creates real ones
// yet (no table, no triggers, no push). What's read is remembered in this
// browser, so the page and the bell in the top bar can be tried out.

export const NOTIFICATION_TYPES = ['request', 'crew', 'reminder', 'commission'];

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// `ago`: how long ago, `to`: the screen it opens; texts are in the locales
// under notifications.examples.<id>
const EXAMPLES = [
  { id: 'request-new', type: 'request', ago: 12 * MINUTE, to: '/aanvragen' },
  { id: 'crew-added', type: 'crew', ago: 2 * HOUR, to: '/commissies' },
  { id: 'reminder-tomorrow', type: 'reminder', ago: 5 * HOUR, to: '/commissies' },
  { id: 'commission-confirmed', type: 'commission', ago: 26 * HOUR, to: '/commissies' },
  { id: 'request-booking', type: 'request', ago: 3 * DAY, to: '/aanvragen', read: true },
  { id: 'crew-changed', type: 'crew', ago: 6 * DAY, to: '/commissies', read: true },
];

// Fixed when the webapp loads, so "12 minutes ago" doesn't drift between screens
const loadedAt = Date.now();
export const NOTIFICATIONS = EXAMPLES.map(({ ago, ...item }) => ({ ...item, createdAt: new Date(loadedAt - ago) }));

const STORAGE_KEY = 'adminNotificationsRead';
const listeners = new Set();

function readStored() {
  try {
    return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]'));
  } catch {
    return new Set();
  }
}

let readIds = readStored();
let snapshot = NOTIFICATIONS.map((item) => ({ ...item, read: Boolean(item.read) || readIds.has(item.id) }));

function setRead(ids) {
  readIds = new Set([...readIds, ...ids]);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...readIds]));
  } catch {
    // Read until the page reloads
  }
  snapshot = NOTIFICATIONS.map((item) => ({ ...item, read: Boolean(item.read) || readIds.has(item.id) }));
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The notifications, newest first, each with `read`. */
export const useNotifications = () => useSyncExternalStore(subscribe, () => snapshot);

export const markRead = (id) => setRead([id]);
export const markAllRead = () => setRead(NOTIFICATIONS.map((item) => item.id));

/** "12 minuten geleden", "gisteren", "3 dagen geleden" */
export function formatAgo(date, lang) {
  const format = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  const minutes = Math.round((date.getTime() - Date.now()) / MINUTE);
  if (Math.abs(minutes) < 60) return format.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return format.format(hours, 'hour');
  return format.format(Math.round(hours / 24), 'day');
}
