import { Camera, Clapperboard, Video } from 'lucide-react';
import { photographerColours } from './calendar.js';
import { isAmount } from './validation.js';
import { GREEN, GREEN_TEXT } from './tones.js';

// Shared by the commission screens (Commissies) and the client.

// The agreement with the client. Delivered, invoiced and paid (by the client)
// are set by hand; done follows by itself once the employees are paid too
export const COMMISSION_STATUSES = ['new', 'offer', 'declined', 'confirmed', 'delivered', 'invoiced', 'paid', 'done', 'cancelled'];
// Each assignment's production steps, per kind of work (photos get their
// colour in the edit), as the backend has them. Cancelled can come anywhere.
export const ASSIGNMENT_STEPS = {
  photo: ['planned', 'shot', 'selected', 'edited', 'delivered'],
  video: ['planned', 'shot', 'selected', 'edited', 'graded', 'delivered'],
  clips: ['planned', 'shot', 'selected', 'edited', 'graded', 'delivered'],
};
export const stepsOf = (type) => ASSIGNMENT_STEPS[type] ?? ASSIGNMENT_STEPS.photo;
export const CATEGORIES = ['corporate', 'event', 'wedding', 'nightlife', 'other'];

// The settings that can differ per category: the general ones, then each
// category's ('other' always follows the general ones)
export const SCOPES = ['general', ...CATEGORIES.filter((category) => category !== 'other')];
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

// Badge colours per status: outlined while new, striped for an offer, light grey planned, full grey confirmed,
// amber while in production, outlined green delivered, striped green invoiced, green paid, solid green done, red declined, solid red cancelled
const GREY = 'bg-neutral-100 text-neutral-700 admin-dark:bg-white/10 admin-dark:text-neutral-200';
const AMBER = 'bg-amber-50 text-amber-700 admin-dark:bg-amber-950/40 admin-dark:text-amber-300';
const RED = 'bg-red-50 text-red-700 admin-dark:bg-red-950/40 admin-dark:text-red-300';
// Not settled yet: the calendar's grey stripes, softer to keep small text readable
const STRIPED = 'text-neutral-800 bg-[image:repeating-linear-gradient(-45deg,#8a8a8a59_0_5px,#8a8a8a2e_5px_10px)] admin-dark:text-neutral-100';
const STATUS_CLASSES = {
  new: 'border border-neutral-500/50 text-neutral-600 admin-dark:border-neutral-300/50 admin-dark:text-white',
  offer: STRIPED,
  planned: GREY,
  confirmed: 'bg-neutral-500 text-white',
  shot: AMBER,
  selected: AMBER,
  edited: AMBER,
  graded: AMBER,
  invoiced: 'text-emerald-900 bg-[image:repeating-linear-gradient(-45deg,#10b98159_0_5px,#10b9812e_5px_10px)] admin-dark:text-emerald-100',
  paid: GREEN,
  done: 'bg-emerald-600 text-white admin-dark:bg-emerald-700',
  delivered: `border border-emerald-600/50 admin-dark:border-emerald-400/50 ${GREEN_TEXT}`,
  declined: RED,
  // The red of the notification badges and the delete buttons
  cancelled: 'bg-[#e41e3f] text-white',
};
export const statusClass = (status) => STATUS_CLASSES[status] ?? GREY;

/**
 * Whether a commission's status can be changed to `status` by hand, as the
 * backend has it: done follows by itself from paid once the employees are
 * paid too (and goes back to paid only when that's no longer so).
 */
export function canMoveTo(commission, status) {
  if (status === commission.status || status === 'done') return false;
  return !(status === 'paid' && commission.status === 'done');
}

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

/** "09:30 – 12:30", where the day is clear already */
export const formatHours = (period, lang) => `${formatTime(period.startAt, lang)} – ${formatTime(period.endAt, lang)}`;

/**
 * Whether one day and the hours say when a commission's jobs are: all start
 * on the same day and last less than a day (into the night is fine).
 */
export function hoursAreEnough(assignments) {
  const periods = assignments.flatMap((assignment) => assignment.periods);
  const days = new Set(periods.map((period) => period.startAt.slice(0, 10)));
  return days.size === 1 && periods.every((period) => asDate(period.endAt) - asDate(period.startAt) < 24 * 60 * 60 * 1000);
}

/** "12 jun. 2027" or "12 jun. – 3 jul. 2027" for a commission's span; `weekday`: "za 12 jun. 2027" or, without what's the same twice, "za 12 – zo 13 jun. 2027" */
export function formatSpan(firstStart, lastEnd, lang, weekday = false) {
  if (!firstStart) return '';
  const options = { ...(weekday && { weekday: 'short' }), day: 'numeric', month: 'short', year: 'numeric' };
  if (weekday && lastEnd) return new Intl.DateTimeFormat(lang, options).formatRange(asDate(firstStart), asDate(lastEnd));
  const from = asDate(firstStart).toLocaleDateString(lang, options);
  const to = lastEnd ? asDate(lastEnd).toLocaleDateString(lang, options) : from;
  return from === to ? from : `${from} – ${to}`;
}

/**
 * "Kasteel van Laarne, Eekhoekstraat 7, 9270 Laarne". A place without a name
 * of its own is called after its street: that shows once.
 */
export function formatLocation(location) {
  if (!location) return '';
  const line1 = [location.street, location.houseNumber].filter(Boolean).join(' ');
  const line2 = [location.postalCode, location.city].filter(Boolean).join(' ');
  const address = [line1, line2].filter(Boolean).join(', ');
  const name = location.name?.trim() ?? '';
  const named = !`${address} `.replace(/,/g, ' ').toLowerCase().startsWith(`${name} `.replace(/,/g, ' ').toLowerCase());
  return [named && name, address].filter(Boolean).join(', ');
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

/** Period values as the API takes them. */
export const periodToInput = (period) => ({ startAt: period.startAt, endAt: period.endAt });

/** An assignment's form values from the API's assignment (or empty). */
// The kinds of work someone can do, in the order of the accounts' screens
export const SKILLS = ['photo', 'clips', 'video'];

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
  periods: assignment?.periods ?? [],
});

/** Whether a form's value still is what the agent filled in (`saved.auto`). */
export const isAuto = (saved, field, value) => Boolean(saved?.auto?.includes(field)) && String(saved[field] ?? '') === String(value ?? '');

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

/** Cancelled or declined: it brings nothing in. */
const isLost = ({ status }) => status === 'cancelled' || status === 'declined';

/** What a commission brings in: its prices added up. */
export const revenueOf = (commission) => (isLost(commission) ? 0 : commission.totalAmount);

/** The mileage of a job, which the client always pays back (of a cancelled job only when it was paid). */
export const chargedTravelOf = (job) => (job.status !== 'cancelled' || job.feePaidAt ? (job.travelFee ?? 0) : 0);

/** What a commission leaves: what it brings in less the fees. */
export const profitOf = (commission) => round2(revenueOf(commission) - commission.totalFees);

/**
 * What a commission brings in (`jobs`: per job, none when it's lost), what it costs per person on it (`people`:
 * their fees and mileage over all their jobs, `open` the jobs without a fee
 * yet) and what it leaves. Those who work without a fee aren't listed. Of
 * what's cancelled or declined, a fee counts only when it was paid; `none`
 * when that leaves nothing to show.
 */
export function resultOf(commission, employees = []) {
  const { assignments, status } = commission;
  const revenue = revenueOf(commission);
  const off = status === 'cancelled' || status === 'declined';
  const counted = assignments.filter((a) => (a.status !== 'cancelled' && !off) || a.feePaidAt);
  const people = new Map();
  for (const { employee, fee, travelFee } of counted) {
    const open = Boolean(employee) && fee === null && !employees.find((e) => e.id === employee.id)?.unpaid;
    if (!fee && !travelFee && !open) continue;
    const id = employee?.id ?? null;
    const person = people.get(id) ?? { id, name: employee && `${employee.name} ${employee.lastname ?? ''}`.trim(), fee: 0, travel: 0, open: 0 };
    person.fee = round2(person.fee + (fee ?? 0));
    person.travel = round2(person.travel + (travelFee ?? 0));
    if (open) person.open += 1;
    people.set(id, person);
  }
  return { revenue, jobs: off ? [] : assignments.map((job) => ({ id: job.id, title: job.title, amount: job.amount, charged: chargedTravelOf(job) })), people: [...people.values()], profit: profitOf(commission), none: isLost(commission) && !commission.totalFees };
}

/** "23,4 km" */
export const formatKm = (km, lang) => `${new Intl.NumberFormat(lang === 'en' ? 'en-BE' : 'nl-BE', { maximumFractionDigits: 1 }).format(km)} km`;

// A photographer's colour in the calendars, for their route on a map
export const photographerHex = (employees, employeeId) => photographerColours(employees ?? [])(employeeId);
