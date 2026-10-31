// The webapp's own address in production (https://app.mircophoto.com,
// VITE_ADMIN_URL in .env.production): the same build is served there and on
// www. Empty in development, where everything runs on one address.
export const ADMIN_URL = (import.meta.env?.VITE_ADMIN_URL ?? '').replace(/\/$/, '');

/** Whether this page is open on the webapp's address. */
export function onAdminHost() {
  if (!ADMIN_URL || typeof window === 'undefined') return false;
  try {
    return window.location.origin === new URL(ADMIN_URL).origin;
  } catch {
    return false;
  }
}
