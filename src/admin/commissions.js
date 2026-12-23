import { Camera, Clapperboard, Video } from 'lucide-react';
import { photographerColours } from './calendar.js';
import { isAmount } from './validation.js';
import { BLUE, GREEN, GREEN_TEXT } from './tones.js';

// Shared by the commission screens (Commissies), the client and the request.

// The agreement with the client. Delivered is set by hand once the client has
// the files; done follows by itself once the client and the employees are paid
export const COMMISSION_STATUSES = ['new', 'offer', 'declined', 'confirmed', 'delivered', 'done', 'cancelled'];
// Each assignment's production steps, per kind of work (photos get their
// colour in the edit), as the backend has them. Cancelled can come anywhere.
export const ASSIGNMENT_STEPS = {
  photo: ['planned', 'shot', 'selected', 'edited', 'delivered'],
  video: ['planned', 'shot', 'selected', 'edited', 'graded', 'delivered'],
  clips: ['planned', 'shot', 'selected', 'edited', 'graded', 'delivered'],
};
export const stepsOf = (type) => ASSIGNMENT_STEPS[type] ?? ASSIGNMENT_STEPS.photo;
export const CATEGORIES = ['corporate', 'event', 'wedding', 'nightlife', 'other'];
// Each kind of shoot its colour (the calendar of your jobs)
export const CATEGORY_COLOURS = {
  corporate: '#0ea5e9',
  event: '#10b981',
  wedding: '#f43f5e',
  nightlife: '#8b5cf6',
  other: '#8a8a8a',
};
export const ASSIGNMENT_TYPES = ['photo', 'video', 'clips'];
export const ASSIGNMENT_TYPE_ICONS = { photo: Camera, video: Video, clips: Clapperboard };

// Badge colours per status: outlined while new, grey for an offer or planned, blue confirmed,
// amber while in production, outlined green delivered (still to be paid), green done, red declined or cancelled
const GREY = 'bg-neutral-100 text-neutral-700 admin-dark:bg-white/10 admin-dark:text-neutral-200';
const AMBER = 'bg-amber-50 text-amber-700 admin-dark:bg-amber-950/40 admin-dark:text-amber-300';
const RED = 'bg-red-50 text-red-700 admin-dark:bg-red-950/40 admin-dark:text-red-300';
const STATUS_CLASSES = {
  new: 'border border-dashed border-neutral-300 text-neutral-600 admin-dark:border-neutral-600 admin-dark:text-neutral-300',
  offer: GREY,
  planned: GREY,
  confirmed: BLUE,
  shot: AMBER,
  selected: AMBER,
  edited: AMBER,
  graded: AMBER,
  done: GREEN,
  delivered: `border border-emerald-600/50 admin-dark:border-emerald-400/50 ${GREEN_TEXT}`,
  declined: RED,
  cancelled: RED,
};
export const statusClass = (status) => STATUS_CLASSES[status] ?? GREY;

/**
 * Whether a commission's status can be changed to `status` by hand, as the
 * backend has it: done follows by itself once everyone is paid (and goes
 * back to delivered only when that's no longer so).
 */
export function canMoveTo(commission, status) {
  if (status === commission.status || status === 'done') return false;
  return !(status === 'delivered' && commission.status === 'done');
}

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

/** "za 12/12/2026": the weekday and the date in numbers */
const formatShortDay = (value, lang) => {
  const date = asDate(value);
  const weekday = date.toLocaleDateString(lang, { weekday: 'short' }).replace(/\.$/, '');
  return `${weekday} ${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
};

/** "za 12/12/2026, 09:30 – 12:30" or across days "… 12/12/2026, 22:00 – zo 13/12/2026, 01:00" */
export function formatPeriod(period, lang) {
  const sameDay = period.startAt.slice(0, 10) === period.endAt.slice(0, 10);
  const start = `${formatShortDay(period.startAt, lang)}, ${formatTime(period.startAt, lang)}`;
  const end = sameDay ? formatTime(period.endAt, lang) : `${formatShortDay(period.endAt, lang)}, ${formatTime(period.endAt, lang)}`;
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

/** "2027-06-12T14:00" moved `days` calendar days, at the same clock time (also across a clock change). */
export function addDays(value, days) {
  const date = asDate(value);
  date.setDate(date.getDate() + days);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// How a day or period can repeat, as Google Calendar offers it
export const REPEATS = ['daily', 'weekdays', 'weekends', 'weekly', 'biweekly'];
// Never more than this many at once
export const MAX_REPEATS = 60;

/**
 * The copies of `period` that a repeat makes, up to and including the day
 * `until` ("2027-07-31"): every day, every weekday (Monday to Friday), every weekend day (Saturday
 * and Sunday),
 * every week or every other week, each as long as the original and at its
 * clock times. Leaves out the ones whose start is already in `existing`.
 */
export function repeatPeriod(period, repeat, until, existing = []) {
  if (!period?.startAt || !period?.endAt || !until || period.endAt <= period.startAt) return [];
  const taken = new Set(existing.map((p) => p.startAt));
  const step = repeat === 'weekly' ? 7 : repeat === 'biweekly' ? 14 : 1;
  const copies = [];
  for (let days = step; copies.length < MAX_REPEATS; days += step) {
    const startAt = addDays(period.startAt, days);
    if (startAt.slice(0, 10) > until) break;
    const weekday = asDate(startAt).getDay();
    const weekend = weekday === 0 || weekday === 6;
    if ((repeat === 'weekdays' && weekend) || (repeat === 'weekends' && !weekend)) continue;
    if (!taken.has(startAt)) copies.push({ startAt, endAt: addDays(period.endAt, days) });
  }
  return copies;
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

/** The request's wished-for days as periods (dates the visitor typed); none when it has none. */
export function requestedPeriods(request) {
  const days = (request.eventDays ?? []).filter((day) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(day.start));
  return days.map((day) => {
    const start = day.start.slice(0, 16);
    let end = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(day.end ?? '') ? day.end.slice(0, 16) : addHours(start, 4);
    // "23:00 – 03:00" on the same date means the next night
    if (end <= start) end = addHours(end, 24);
    return { startAt: start, endAt: end };
  });
}

/** The periods a job made from a request starts with: its days, else an empty one. */
export function periodsFromRequest(request) {
  const periods = requestedPeriods(request);
  return periods.length ? periods : [newPeriod()];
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
  // A fixed amount, or by the hour at a rate
  feeBy: (assignment?.feeRate ?? null) === null ? 'fixed' : 'hour',
  feeRate: assignment?.feeRate ?? '',
  // Already paid by the hour: stays what was paid while the rate does
  settled: assignment?.feePaidAt && (assignment.feeRate ?? null) !== null ? { rate: assignment.feeRate, fee: assignment.fee } : null,
  travelFee: assignment?.travelFee ?? '',
  // Several days: there and back every day, or one trip
  travelPerDay: assignment?.travelPerDay ?? true,
  feePaidAt: assignment?.feePaidAt ?? '',
  deliveryDue: assignment?.deliveryDue ?? '',
  periods: assignment?.periods ?? [],
});

const isEmpty = (value) => value === '' || value === null || value === undefined;
const numberOrNull = (value) => (isEmpty(value) ? null : Number(value));

/** The fee of the form values: the amount itself, or the hours at the rate ('' for none). */
export function feeOf(values) {
  if (values.feeBy !== 'hour') return values.fee;
  if (isEmpty(values.feeRate)) return '';
  const { settled } = values;
  if (settled && values.feePaidAt && Number(values.feeRate) === settled.rate) return settled.fee ?? '';
  const hours = hoursOf(values.periods);
  return hours ? round2(hours * Number(values.feeRate)) : '';
}

/** The form values as the API takes them. */
export const assignmentToInput = (values) => ({
  type: values.type,
  employeeId: values.employeeId ? Number(values.employeeId) : null,
  title: values.title.trim(),
  description: values.description.trim() || null,
  status: values.status,
  amount: numberOrNull(values.amount),
  fee: numberOrNull(feeOf(values)),
  feeRate: values.feeBy === 'hour' ? numberOrNull(values.feeRate) : null,
  travelFee: numberOrNull(values.travelFee),
  travelPerDay: values.travelPerDay,
  // Paid only while there is a fee or a mileage allowance
  feePaidAt: isEmpty(feeOf(values)) && isEmpty(values.travelFee) ? null : values.feePaidAt || null,
  deliveryDue: values.deliveryDue || null,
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
  if (values.feeBy === 'hour') {
    if (!isEmpty(values.feeRate) && (!isAmount(values.feeRate) || Number(values.feeRate) > 9999)) errors.fee = 'commissions.errors.amount';
  } else if (!isEmpty(values.fee) && !isAmount(values.fee)) errors.fee = 'commissions.errors.amount';
  if (!isEmpty(values.travelFee) && !isAmount(values.travelFee)) errors.travelFee = 'commissions.errors.amount';
  if (!(isEmpty(feeOf(values)) && isEmpty(values.travelFee)) && values.feePaidAt && values.feePaidAt > today()) errors.feePaidAt = 'commissions.errors.paidInFuture';
  // A whole number, 1 to 32767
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

// ---- Travel and the suggested fee ----

const round2 = (n) => Math.round(n * 100) / 100;

/** The hours of a job: its days together (those with both times). */
export function hoursOf(periods = []) {
  const ms = periods.reduce((sum, { startAt, endAt }) => {
    const length = startAt && endAt ? asDate(endAt) - asDate(startAt) : 0;
    return sum + (length > 0 ? length : 0);
  }, 0);
  return round2(ms / 3600000);
}

/** The days of a job: those something starts on. */
const daysOf = (periods = []) => [...new Set(periods.map((p) => p.startAt?.slice(0, 10)).filter(Boolean))].sort();

/**
 * How often someone drives there for their jobs: once per day, or only for
 * the first day of a job with one trip. Two jobs on a day are one trip.
 */
export const tripsOf = (jobs) => new Set(jobs.flatMap(({ periods, travelPerDay = true }) => (travelPerDay ? daysOf(periods) : daysOf(periods).slice(0, 1)))).size || 1;

/** Travel costs: there and back, for every trip. `km`: one way. */
export const travelCost = (km, kmRate, trips) => round2(trips * 2 * km * kmRate);

/**
 * The fee a job suggests: its hours at the person's hourly rate, plus the
 * route there and back (every day, or once) at their rate per kilometre. `meters`:
 * the route one way, null without one (no address). Null when there's
 * nothing to go on.
 */
export function feeSuggestion({ periods, travelPerDay, meters, hourlyRate, kmRate }) {
  const hours = hoursOf(periods);
  const km = meters === null || meters === undefined ? null : Math.round(meters / 100) / 10;
  const trips = tripsOf([{ periods, travelPerDay }]);
  const hasWork = hourlyRate !== null && hourlyRate !== undefined && hours > 0;
  const hasTravel = kmRate !== null && kmRate !== undefined && km !== null;
  if (!hasWork && !hasTravel) return null;
  const work = hasWork ? round2(hours * hourlyRate) : 0;
  const travel = hasTravel ? travelCost(km, kmRate, trips) : 0;
  return { hours, km, trips, days: daysOf(periods).length, work, travel, fee: round2(work + travel), hasWork, hasTravel };
}

/** Cancelled or declined, and not paid: it brings nothing in. */
const isLost = ({ status, paidAt }) => (status === 'cancelled' || status === 'declined') && !paidAt;

/** What a commission brings in: its prices added up. */
export const revenueOf = (commission) => (isLost(commission) ? 0 : commission.totalAmount);

/** What a commission leaves: what it brings in less the fees. */
export const profitOf = (commission) => round2(revenueOf(commission) - commission.totalFees);

/**
 * What a commission brings in, costs in fees (mileage included) and leaves.
 * Of what's cancelled or declined, a fee counts only when it was paid;
 * `none` when that leaves nothing to show. `open`: jobs whose
 * employee has no fee yet, except those who work without one.
 */
export function resultOf(commission, employees = []) {
  const { assignments, status } = commission;
  const revenue = revenueOf(commission);
  const off = status === 'cancelled' || status === 'declined';
  const fees = round2(commission.totalFees);
  const counted = assignments.filter((a) => (a.status !== 'cancelled' && !off) || a.feePaidAt);
  const travel = round2(counted.reduce((sum, a) => sum + (a.travelFee ?? 0), 0));
  const open = counted.filter((a) => a.employee && a.fee === null && !employees.find((e) => e.id === a.employee.id)?.unpaid).length;
  return { revenue, fees, travel, profit: profitOf(commission), open, none: isLost(commission) && !fees };
}

/** "23,4 km" */
export const formatKm = (km, lang) => `${new Intl.NumberFormat(lang === 'en' ? 'en-BE' : 'nl-BE', { maximumFractionDigits: 1 }).format(km)} km`;

// A photographer's colour in the calendars, for their route on a map
export const photographerHex = (employees, employeeId) => photographerColours(employees ?? [])(employeeId);
