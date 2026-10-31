// Shared by the request screens (Aanvragen) and the client screen.
import { formatTelephone } from './clients.js';

/** "Lotte Peeters" */
export const requestName = (request) => [request.firstName, request.surname].filter(Boolean).join(' ');

/** A database timestamp ("2026-10-31 14:05:00", UTC) as a Date. */
export const parseTimestamp = (value) => new Date(`${value.replace(' ', 'T')}Z`);

/** "31 okt. 2026, 14:05" */
export const formatReceived = (value, lang) =>
  parseTimestamp(value).toLocaleString(lang, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** A form date ("2027-06-12T14:00") as "za 12 jun. 2027, 14:00". */
export function formatEventMoment(value, lang) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** The client form's starting values for a new client made from a request. */
export function clientFromRequest(request) {
  const company = Boolean(request.companyName);
  const enterprise = /^BE\d{10}$/.test(request.vatNormalized ?? '') ? request.vatNormalized.slice(2) : '';
  return {
    type: company ? 'company' : 'private',
    name: company ? request.companyName : requestName(request),
    contactName: company ? requestName(request) : '',
    email: request.email ?? '',
    telephone: request.phone ? formatTelephone(request.phone.replace(/\s/g, '')) : '',
    enterpriseNumber: enterprise ? `${enterprise.slice(0, 4)}.${enterprise.slice(4, 7)}.${enterprise.slice(7)}` : '',
  };
}
