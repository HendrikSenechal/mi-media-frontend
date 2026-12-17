import { Camera, Clapperboard, Video } from 'lucide-react';
import { isAmount } from './validation.js';

// Shared by the commission screens (Commissies), the client and the request.

// The agreement with the client; done follows by itself once every
// assignment is delivered
export const COMMISSION_STATUSES = ['offer', 'declined', 'confirmed', 'done', 'cancelled'];
// Each assignment's production steps, per kind of work (photos get their
// colour in the edit), as the backend has them. Cancelled can come anywhere.
export const ASSIGNMENT_STEPS = {
  photo: ['planned', 'shot', 'selected', 'edited', 'delivered'],
  video: ['planned', 'shot', 'selected', 'edited', 'graded', 'delivered'],
  clips: ['planned', 'shot', 'selected', 'edited', 'graded', 'delivered'],
};
export const stepsOf = (type) => ASSIGNMENT_STEPS[type] ?? ASSIGNMENT_STEPS.photo;
export const CATEGORIES = ['corporate', 'event', 'wedding', 'nightlife', 'other'];
export const ASSIGNMENT_TYPES = ['photo', 'video', 'clips'];
export const ASSIGNMENT_TYPE_ICONS = { photo: Camera, video: Video, clips: Clapperboard };

// Badge colours per status: grey for an offer or planned, blue confirmed,
// amber while in production, green done or delivered, red declined or cancelled
const GREY = 'bg-neutral-100 text-neutral-700 admin-dark:bg-white/10 admin-dark:text-neutral-200';
const AMBER = 'bg-amber-50 text-amber-700 admin-dark:bg-amber-950/40 admin-dark:text-amber-300';
const GREEN = 'bg-green-50 text-green-700 admin-dark:bg-green-950/40 admin-dark:text-green-400';
const RED = 'bg-red-50 text-red-700 admin-dark:bg-red-950/40 admin-dark:text-red-300';
const STATUS_CLASSES = {
  offer: GREY,
  planned: GREY,
  confirmed: 'bg-blue-50 text-blue-700 admin-dark:bg-blue-950/40 admin-dark:text-blue-300',
  shot: AMBER,
  selected: AMBER,
  edited: AMBER,
  graded: AMBER,
  done: GREEN,
  delivered: GREEN,
  declined: RED,
  cancelled: RED,
};
export const statusClass = (status) => STATUS_CLASSES[status] ?? GREY;

// Each kind of commission its colour in the calendar: the item, and its dot
// in the legend
export const CATEGORY_CLASSES = {
  corporate: { item: 'bg-sky-100 text-sky-900 hover:bg-sky-200 admin-dark:bg-sky-500/20 admin-dark:text-sky-100 admin-dark:hover:bg-sky-500/30', dot: 'bg-sky-500' },
  event: { item: 'bg-amber-100 text-amber-900 hover:bg-amber-200 admin-dark:bg-amber-500/20 admin-dark:text-amber-100 admin-dark:hover:bg-amber-500/30', dot: 'bg-amber-500' },
  wedding: { item: 'bg-pink-100 text-pink-900 hover:bg-pink-200 admin-dark:bg-pink-500/20 admin-dark:text-pink-100 admin-dark:hover:bg-pink-500/30', dot: 'bg-pink-500' },
  nightlife: { item: 'bg-violet-100 text-violet-900 hover:bg-violet-200 admin-dark:bg-violet-500/25 admin-dark:text-violet-100 admin-dark:hover:bg-violet-500/35', dot: 'bg-violet-500' },
  other: { item: 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200 admin-dark:bg-emerald-500/20 admin-dark:text-emerald-100 admin-dark:hover:bg-emerald-500/30', dot: 'bg-emerald-500' },
};
export const categoryClasses = (category) => CATEGORY_CLASSES[category] ?? CATEGORY_CLASSES.other;

/** Where the payment is: open, invoiced or paid. */
export const paymentOf = (commission) => (commission.paidAt ? 'paid' : commission.invoicedAt ? 'invoiced' : 'open');

/** € 2.450,50 */
export const formatMoney = (amount, lang) =>
  amount === null || amount === undefined
    ? ''
    : new Intl.NumberFormat(lang === 'en' ? 'en-BE' : 'nl-BE', { style: 'currency', currency: 'EUR' }).format(amount);

// A planned time ("2027-06-12T14:00", local) as a Date in the browser
const asDate = (value) => new Date(value);

/** "za 12 jun. 2027" */
export const formatDay = (value, lang) =>
  asDate(value).toLocaleDateString(lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** "14:00" */
export const formatTime = (value, lang) => asDate(value).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });

/** "za 12 jun. 2027, 14:00 – 23:30" or across days "… 12 jun. 14:00 – zo 13 jun. 01:00" */
export function formatPeriod(period, lang) {
  const sameDay = period.startAt.slice(0, 10) === period.endAt.slice(0, 10);
  const start = `${formatDay(period.startAt, lang)}, ${formatTime(period.startAt, lang)}`;
  const end = sameDay ? formatTime(period.endAt, lang) : `${formatDay(period.endAt, lang)}, ${formatTime(period.endAt, lang)}`;
  return `${start} – ${end}`;
}

/** "12 jun. 2027" or "12 jun. – 3 jul. 2027" for a commission's span */
export function formatSpan(firstStart, lastEnd, lang) {
  if (!firstStart) return '';
  const options = { day: 'numeric', month: 'short', year: 'numeric' };
  const from = asDate(firstStart).toLocaleDateString(lang, options);
  const to = lastEnd ? asDate(lastEnd).toLocaleDateString(lang, options) : from;
  return from === to ? from : `${from} – ${to}`;
}

/** "Kasteel van Laarne, Eekhoekstraat 7, 9270 Laarne" */
export function formatLocation(location) {
  if (!location) return '';
  const line1 = [location.street, location.houseNumber].filter(Boolean).join(' ');
  const line2 = [location.postalCode, location.city].filter(Boolean).join(' ');
  return [location.name, line1, line2].filter(Boolean).join(', ');
}

// "2027-06-12T14:00" for <input type="datetime-local">, an hour later, etc.
export function addHours(value, hours) {
  const date = asDate(value);
  date.setHours(date.getHours() + hours);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** A new, empty period: tomorrow 10:00 – 18:00 (or after the last one). */
export function newPeriod(after) {
  if (after?.startAt) {
    const start = addHours(after.startAt, 24);
    return { startAt: start, endAt: addHours(after.endAt || start, 24) };
  }
  const tomorrow = addHours(new Date().toISOString().slice(0, 10) + 'T10:00', 24);
  return { startAt: tomorrow, endAt: addHours(tomorrow, 8) };
}

/** The request's wished-for days as periods (dates the visitor typed). */
export function periodsFromRequest(request) {
  const days = (request.eventDays ?? []).filter((day) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(day.start));
  if (!days.length) return [newPeriod()];
  return days.map((day) => {
    const start = day.start.slice(0, 16);
    let end = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(day.end ?? '') ? day.end.slice(0, 16) : addHours(start, 4);
    // "23:00 – 03:00" on the same date means the next night
    if (end <= start) end = addHours(end, 24);
    return { startAt: start, endAt: end };
  });
}

/** The category a website page suggests (/nl/foto/wedding -> wedding). */
export function categoryFromPage(page) {
  if (/wedding/.test(page ?? '')) return 'wedding';
  if (/nightlife/.test(page ?? '')) return 'nightlife';
  if (/event/.test(page ?? '')) return 'event';
  return 'other';
}

/** Period values as the API takes them. */
export const periodToInput = (period) => ({ startAt: period.startAt, endAt: period.endAt });

/** An assignment's form values from the API's assignment (or empty). */
export const assignmentToValues = (assignment) => ({
  type: assignment?.type ?? 'photo',
  employeeId: assignment?.employee ? String(assignment.employee.id) : '',
  title: assignment?.title ?? '',
  description: assignment?.description ?? '',
  status: assignment?.status ?? 'planned',
  amount: assignment?.amount ?? '',
  fee: assignment?.fee ?? '',
  feePaidAt: assignment?.feePaidAt ?? '',
  deliveryDue: assignment?.deliveryDue ?? '',
  deliverables: assignment?.deliverables ?? '',
  periods: assignment?.periods ?? [],
});

const isEmpty = (value) => value === '' || value === null || value === undefined;
const numberOrNull = (value) => (isEmpty(value) ? null : Number(value));

/** The form values as the API takes them. */
export const assignmentToInput = (values) => ({
  type: values.type,
  employeeId: values.employeeId ? Number(values.employeeId) : null,
  title: values.title.trim(),
  description: values.description.trim() || null,
  status: values.status,
  amount: numberOrNull(values.amount),
  fee: numberOrNull(values.fee),
  // Paid only while there is a fee
  feePaidAt: isEmpty(values.fee) ? null : values.feePaidAt || null,
  deliveryDue: values.deliveryDue || null,
  deliverables: numberOrNull(values.deliverables),
  periods: values.periods.map(periodToInput),
});

/** Today in Belgium, "2027-06-12". */
export const today = () => new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Brussels' }).slice(0, 10);

/** "12 jun. 2027" for a day ("2027-06-12"). */
export const formatDate = (day, lang) =>
  new Date(`${day}T00:00`).toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * How urgent a delivery is: 'late' past its deadline, 'soon' within three
 * days, otherwise 'planned'; 'done' once delivered or cancelled.
 */
export function deliveryUrgency(daysLeft, status) {
  if (status === 'delivered' || status === 'cancelled') return 'done';
  if (daysLeft < 0) return 'late';
  return daysLeft <= 3 ? 'soon' : 'planned';
}

/** Days from today to a day: negative when it's past. */
export const daysUntil = (day) => Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today()}T00:00:00Z`)) / 86_400_000);

// Badge colours per urgency of a delivery
export const URGENCY_CLASSES = { late: RED, soon: AMBER, planned: GREY, done: GREEN };

/**
 * What's wrong with an assignment's values, by field (translation keys).
 * A period's start and end are `start0`, `end0`, `start1`...
 */
export function assignmentErrors(values) {
  const errors = {};
  if (!values.title.trim()) errors.title = 'commissions.errors.assignmentTitle';
  if (!isEmpty(values.amount) && !isAmount(values.amount)) errors.amount = 'commissions.errors.amount';
  if (!isEmpty(values.fee) && !isAmount(values.fee)) errors.fee = 'commissions.errors.amount';
  if (!isEmpty(values.fee) && values.feePaidAt && values.feePaidAt > today()) errors.feePaidAt = 'commissions.errors.paidInFuture';
  // A whole number, 1 to 32767
  const deliverables = String(values.deliverables ?? '').trim();
  if (deliverables && !(/^\d{1,5}$/.test(deliverables) && Number(deliverables) >= 1 && Number(deliverables) <= 32767)) errors.deliverables = 'commissions.errors.deliverables';
  // Not to be delivered before its first day
  const firstDay = values.periods.map((p) => p.startAt?.slice(0, 10)).filter(Boolean).sort()[0];
  if (values.deliveryDue && firstDay && values.deliveryDue < firstDay) errors.deliveryDue = 'commissions.errors.deliveryBeforeStart';
  if (!values.periods.length) errors.periods = 'commissions.errors.noPeriods';
  values.periods.forEach((period, i) => {
    if (!period.startAt) errors[`start${i}`] = 'commissions.errors.startMissing';
    if (!period.endAt) errors[`end${i}`] = 'commissions.errors.endMissing';
    else if (period.startAt && period.endAt <= period.startAt) errors[`end${i}`] = 'commissions.errors.endBeforeStart';
  });
  return errors;
}

/** What's wrong with a commission's values, by field (translation keys). */
export function commissionErrors(values) {
  const errors = {};
  if (!values.client) errors.client = 'commissions.errors.client';
  if (!values.title.trim()) errors.title = 'commissions.errors.title';
  if (values.paidAt && values.invoicedAt && values.paidAt < values.invoicedAt) errors.paidAt = 'commissions.errors.paidBeforeInvoiced';
  return errors;
}
