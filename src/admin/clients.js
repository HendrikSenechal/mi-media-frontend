// Shared by the client screens (Klanten): how a client's details are shown.
import { isEmail, isEnterpriseNumber, isPostalCode, isTelephone, isWebsite } from './validation.js';

/** "Veldstraat 12, 9000 Gent" (plus the country when it isn't Belgium). */
export function formatAddress(client) {
  const line1 = [client.street, client.houseNumber].filter(Boolean).join(' ');
  const line2 = [client.postalCode, client.city].filter(Boolean).join(' ');
  const country = client.country && client.country !== 'BE' ? client.country : null;
  return [line1, line2, country].filter(Boolean).join(', ');
}

/** 0123456749 -> 0123.456.749 */
export const formatEnterpriseNumber = (number) =>
  number ? `${number.slice(0, 4)}.${number.slice(4, 7)}.${number.slice(7)}` : '';

/** +3291234567 -> +32 9 123 45 67 (Belgian numbers; others as stored) */
export function formatTelephone(phone) {
  if (!phone?.startsWith('+32')) return phone ?? '';
  const national = phone.slice(3);
  // Mobile (4xx) and the big zones (2, 3, 4, 9) have a short area code
  const area = /^4\d{2}/.test(national) ? 3 : /^[2349]/.test(national) ? 1 : 2;
  // The rest in pairs, three digits first when the count is odd: 123 45 67
  const rest = national.slice(area);
  const first = rest.length % 2 ? 3 : 2;
  const groups = [rest.slice(0, first), ...(rest.slice(first).match(/\d{2}/g) ?? [])];
  return ['+32', national.slice(0, area), ...groups].filter(Boolean).join(' ');
}

/** The website without https:// and a trailing slash, for display. */
export const displayWebsite = (url) => url?.replace(/^https?:\/\//, '').replace(/\/$/, '') ?? '';

/** A route to the client's address in Google Maps. */
export function routeUrl(client) {
  const destination =
    client.latitude !== null && client.longitude !== null
      ? `${client.latitude},${client.longitude}`
      : formatAddress(client);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

/** A backend error as [field, translation key], for the client form. */
export function clientFieldError(error) {
  const status = error?.response?.status;
  const message = String(error?.response?.data?.message ?? '');
  if (status === 409) return ['enterpriseNumber', 'clients.errors.enterpriseTaken'];
  if (/enterprise/i.test(message)) return ['enterpriseNumber', 'clients.errors.enterprise'];
  if (/phone/i.test(message)) return ['telephone', 'clients.errors.telephone'];
  if (/website/i.test(message)) return ['website', 'clients.errors.website'];
  if (/email/i.test(message)) return ['email', 'clients.errors.email'];
  return null;
}

/** What's wrong with the client form's values, by field (translation keys). */
export function clientErrors(values) {
  const company = values.type === 'company';
  const filled = (key) => values[key].trim() !== '';
  const errors = {};
  if (!filled('name')) errors.name = 'clients.errors.name';
  if (filled('email') && !isEmail(values.email)) errors.email = 'clients.errors.email';
  if (filled('telephone') && !isTelephone(values.telephone)) errors.telephone = 'clients.errors.telephone';
  if (company && filled('website') && !isWebsite(values.website)) errors.website = 'clients.errors.website';
  if (company && filled('enterpriseNumber') && !isEnterpriseNumber(values.enterpriseNumber)) {
    errors.enterpriseNumber = 'clients.errors.enterprise';
  }
  if (filled('postalCode') && !isPostalCode(values.postalCode, values.country)) errors.postalCode = 'clients.errors.postalCode';
  return errors;
}
