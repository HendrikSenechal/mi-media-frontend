import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { AlertTriangle, Ban, Building2, ChevronsRight, Inbox, Lock, MapPin, Package, Pencil, Plus, User, UserX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import AssignmentFields from '../components/assignment-fields.jsx';
import AnswerCard from '../components/answer-card.jsx';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import RequestPanel from '../components/request-panel.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { useConfirmLeave, useUnsavedValues } from '../contexts/unsaved.js';
import {
  ASSIGNMENT_TYPE_ICONS,
  assignmentErrors,
  assignmentToInput,
  assignmentToValues,
  daysUntil,
  deliveryUrgency,
  formatDate,
  formatLocation,
  formatMoney,
  formatPeriod,
  formatSpan,
  newPeriod,
  paymentOf,
  periodsFromRequest,
  photographerHex,
  statusClass,
  stepsOf,
  URGENCY_CLASSES,
  resultOf,
} from '../commissions.js';
import { useFieldErrors } from '../validation.js';
import { GREEN_TEXT } from '../tones.js';

// Leaflet only loads with this screen
const RouteMap = lazy(() => import('../components/route-map.jsx'));

const secondaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60';
// The same, round with only an icon
const iconClass = `${secondaryClass} size-8.5 shrink-0 justify-center p-0!`;
const linkClass = 'text-gold-200 underline-offset-2 hover:underline';
const isAffectedKey = (key) => typeof key === 'string' && ['commissions', 'requests', 'clients', 'fiscal-years'].some((prefix) => key.startsWith(prefix));

const hasPoint = (location) => location?.latitude !== null && location?.latitude !== undefined && location?.longitude !== null;

function Badge({ status, children }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(status)}`}>{children}</span>;
}

// The kind of work: outlined, so it doesn't read as a status
const PILL_CATEGORY = 'border border-neutral-200 text-neutral-700 admin-dark:border-neutral-600 admin-dark:text-neutral-200';
// Something that still has to be filled in
const PILL_MISSING = 'bg-amber-50 text-amber-700 admin-dark:bg-amber-950/40 admin-dark:text-amber-300';

function Pill({ className, children }) {
  return <span className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}>{children}</span>;
}

function Row({ label, children }) {
  if (!children) return null;
  return (
    <div className="py-2.5">
      <dt className="text-sm text-neutral-500 admin-dark:text-neutral-400">{label}</dt>
      <dd className="mt-0.5 min-w-0 break-words">{children}</dd>
    </div>
  );
}

// An amount or its payment: the label left, what it is right; below it how
// it adds up (`sum`) and a note
function MoneyRow({ label, sum, note, children }) {
  if (!children) return null;
  return (
    <div className="py-2.5">
      <div className="flex items-center justify-between gap-3">
        <dt className="text-sm text-neutral-500 admin-dark:text-neutral-400">{label}</dt>
        <dd className="min-w-0 text-right break-words tabular-nums">{children}</dd>
      </div>
      {sum && <p className="text-right text-xs whitespace-nowrap text-neutral-500 tabular-nums admin-dark:text-neutral-400">{sum}</p>}
      {note && <p className="text-xs text-amber-700 admin-dark:text-amber-300">{note}</p>}
    </div>
  );
}

// "13 jun., 09:12" for when a step was reached
const reachedLabel = (value, lang) => new Date(value).toLocaleString(lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// The theme's gradient (gold-100 at 0, 200 at 35%, 300 at 70%, 400 at the
// end, as bg-gold-gradient) at a point between 0 and 1, as a CSS colour
const GRADIENT_STOPS = [
  [0, 'var(--color-gold-100)'],
  [0.35, 'var(--color-gold-200)'],
  [0.7, 'var(--color-gold-300)'],
  [1, 'var(--color-gold-400)'],
];
function gradientAt(point) {
  const end = GRADIENT_STOPS.findIndex(([at]) => at >= point);
  if (end <= 0) return GRADIENT_STOPS[0][1];
  const [[from, fromColour], [to, toColour]] = [GRADIENT_STOPS[end - 1], GRADIENT_STOPS[end]];
  const share = Math.round(((point - from) / (to - from)) * 100);
  return `color-mix(in srgb, ${toColour} ${share}%, ${fromColour})`;
}

/**
 * When each step up to the current one was reached. One that was skipped
 * (from planned straight to edited) was behind it when the next one was
 * reached; being shot is over with its last day at the latest.
 */
function stepDates(assignment, steps, current) {
  // The last time each was reached (a step can come back after a correction)
  const reached = Object.fromEntries(assignment.steps.map((s) => [s.step, s.reachedAt]));
  const dates = {};
  let next = null;
  for (let i = current; i >= 0; i--) {
    let date = reached[steps[i]] ?? next;
    if (steps[i] === 'shot' && !reached.shot) {
      const end = assignment.periods.map((p) => p.endAt).sort((a, b) => new Date(a) - new Date(b)).at(-1);
      if (end && date && new Date(end) < new Date(date)) date = end;
    }
    dates[steps[i]] = date;
    next = date;
  }
  return dates;
}

/**
 * The assignment's track and trace: its production steps in a row, those
 * behind it filled, each with when it was reached. In a narrow card (a phone)
 * below each other, as their names don't fit side by side.
 */
function Tracking({ assignment }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const steps = stepsOf(assignment.type);
  const current = steps.indexOf(assignment.status);

  if (assignment.status === 'cancelled') {
    const cancelledAt = assignment.steps.findLast((s) => s.step === 'cancelled')?.reachedAt;
    return (
      <p className="flex items-center gap-2 text-sm text-red-700 admin-dark:text-red-300">
        <Ban className="size-4" />
        {cancelledAt ? t('commissions.cancelledOn', { date: reachedLabel(cancelledAt, i18n.language) }) : t('commissions.assignmentStatuses.cancelled')}
      </p>
    );
  }

  // The line runs from the first step's centre to the last; its reached part
  // is the theme's gradient, from the first step to the current one
  const column = 100 / steps.length;
  const dates = stepDates(assignment, steps, current);
  const colourOf = (i) => gradientAt(current ? i / current : 0);

  return (
    <ol className="relative grid gap-y-2 @[26rem]:grid-cols-(--steps)" style={{ '--steps': `repeat(${steps.length}, minmax(0, 1fr))` }} aria-label={t('commissions.tracking')}>
      <span className="absolute top-1.5 hidden h-0.5 -translate-y-1/2 bg-neutral-200 @[26rem]:block admin-dark:bg-neutral-700" style={{ left: `${column / 2}%`, right: `${column / 2}%` }} />
      {current > 0 && <span className="absolute top-1.5 hidden h-0.5 -translate-y-1/2 bg-gold-gradient @[26rem]:block" style={{ left: `${column / 2}%`, width: `${current * column}%` }} />}
      {steps.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step} className="relative flex items-center gap-2.5 @[26rem]:flex-col @[26rem]:gap-1 @[26rem]:text-center" aria-current={i === current ? 'step' : undefined}>
            {/* Below each other: the line down to the next step */}
            {i < steps.length - 1 && (
              <span
                className="absolute top-1/2 left-1.5 h-[calc(100%+0.5rem)] w-0.5 -translate-x-1/2 bg-neutral-200 @[26rem]:hidden admin-dark:bg-neutral-700"
                style={i < current ? { background: `linear-gradient(${colourOf(i)}, ${colourOf(i + 1)})` } : undefined}
              />
            )}
            <span
              // Above the line; a reached step in the gradient's colour at its place
              className={`relative z-10 size-3 shrink-0 rounded-full ${
                done ? '' : 'border-2 border-neutral-200 bg-white admin-dark:border-neutral-700 admin-dark:bg-neutral-800'
              } ${i === current ? 'ring-3 ring-gold-300/25' : ''}`}
              style={done ? { backgroundColor: colourOf(i) } : undefined}
            />
            <span className={`text-xs @[26rem]:text-[11px] @[26rem]:tracking-tight @lg:text-xs @lg:tracking-normal ${i === current ? 'font-bold' : done ? 'font-medium' : 'text-neutral-500 admin-dark:text-neutral-400'}`}>
              {t(`commissions.assignmentStatuses.${step}`)}
            </span>
            {dates[step] && <span className="ml-auto text-[11px] text-neutral-500 @[26rem]:-mt-1 whitespace-nowrap @[26rem]:ml-0 @[26rem]:text-[10.5px] @[26rem]:leading-4 @[26rem]:tracking-tight @lg:text-[11px] @lg:tracking-normal admin-dark:text-neutral-400">{reachedLabel(dates[step], i18n.language)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Its double bookings: the other jobs its employee has at the same time,
 * each with a link to its commission.
 */
function Conflicts({ assignment }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  if (!assignment.conflicts?.length || assignment.status === 'cancelled') return null;
  const name = `${assignment.employee?.name ?? ''} ${assignment.employee?.lastname ?? ''}`.trim();

  return (
    <div role="alert" className="mb-4 flex items-start gap-2 rounded-item bg-red-50 p-3 text-sm text-red-800 admin-dark:bg-red-500/10 admin-dark:text-red-300">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">
        <p className="font-semibold">{t('commissions.doubleBooked', { name })}</p>
        <ul className="mt-1 flex flex-col gap-0.5">
          {assignment.conflicts.map((conflict) => (
            <li key={`${conflict.assignmentId}-${conflict.startAt}`}>
              <Link to={adminPath(`/commissies/${conflict.commissionId}`)} className="font-medium underline-offset-2 hover:underline">
                {conflict.assignmentTitle} · {conflict.commissionTitle}
              </Link>
              <span className="text-red-700/80 admin-dark:text-red-300/80"> — {formatPeriod(conflict, i18n.language)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** By when it's delivered; red when late, amber when close. */
function Delivery({ assignment }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  if (!assignment.deliveryDue) return null;
  const date = formatDate(assignment.deliveryDue, i18n.language);
  const daysLeft = assignment.deliveryDue ? daysUntil(assignment.deliveryDue) : null;
  const urgency = assignment.deliveryDue ? deliveryUrgency(daysLeft, assignment.status) : 'planned';

  return (
    <p className="flex flex-wrap items-center gap-2 text-sm">
      {/* The icon says it's the delivery; in words on hover and for screen readers */}
      <span className="flex items-center gap-2 font-medium" title={t('commissions.deliverBy', { date })}>
        <Package className="size-4 shrink-0 text-neutral-500 admin-dark:text-neutral-400" role="img" aria-label={t('commissions.fields.deliveryDue')} />
        {date}
      </span>
      {assignment.deliveryDue && urgency !== 'done' && (
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${URGENCY_CLASSES[urgency]}`}>{t(`deliveries.daysLeft.${daysLeft < 0 ? 'late' : daysLeft === 0 ? 'today' : 'left'}`, { count: Math.abs(daysLeft) })}</span>
      )}
    </p>
  );
}

/**
 * What a job costs the client, what goes to the employee (mileage included)
 * and what's left, counted as in the commission's own totals: of what's
 * cancelled or declined a fee counts only when it was paid. Without one, a
 * lost commission's job shows just its price. What's missing says so.
 */
function JobMoney({ assignment, commission, unpaid }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  // In one piece: the column is narrow
  const money = (amount) => <span className="whitespace-nowrap">{formatMoney(amount, i18n.language)}</span>;
  const { fee, travelFee, employee, feePaidAt } = assignment;
  const off = ['cancelled', 'declined'].includes(commission.status);
  const counts = (assignment.status !== 'cancelled' && !off) || Boolean(feePaidAt);
  const lost = off && !commission.paidAt;
  const amount = lost && counts ? 0 : assignment.amount;
  const fees = counts ? (fee ?? 0) + (travelFee ?? 0) : 0;
  const noFee = counts && Boolean(employee) && fee === null && !unpaid;
  const profit = amount === null ? null : Math.round((amount - fees) * 100) / 100;
  const missing = (text) => <span className="whitespace-nowrap text-amber-700 admin-dark:text-amber-300">{text}</span>;

  return (
    <dl className="divide-y divide-neutral-100 text-sm admin-dark:divide-neutral-700 [&>*]:py-1.5 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0 [&_dt]:whitespace-nowrap">
      <MoneyRow label={t('commissions.fields.revenue')}>{amount === null ? missing(t('commissions.notSet')) : money(amount)}</MoneyRow>
      {(!lost || counts) && (
        <>
          <MoneyRow label={t('commissions.fields.totalFee')} sum={counts && fee > 0 && travelFee > 0 && <>{money(fee)} + {money(travelFee)}</>}>
            {noFee && !fees ? missing(t('commissions.notSet')) : money(fees)}
          </MoneyRow>
          <MoneyRow label={t('commissions.fields.jobProfit')}>
            {profit === null ? '—' : <span className={`font-semibold ${profit < 0 ? 'text-red-700 admin-dark:text-red-300' : GREEN_TEXT}`}>{money(profit)}</span>}
          </MoneyRow>
        </>
      )}
    </dl>
  );
}

// One assignment: what, who, price, its track and trace (its step) and its days
function AssignmentCard({ assignment, commission, employees, onStep, busy }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const TypeIcon = ASSIGNMENT_TYPE_ICONS[assignment.type];
  const steps = stepsOf(assignment.type);
  // Until it's shot: whether they can come; from then on: how far it is (a
  // job goes to 'shot' by itself once its last day is over)
  const planned = assignment.status === 'planned';
  const next = assignment.status === 'cancelled' ? null : steps[steps.indexOf(assignment.status) + 1];

  return (
    <article className="@container rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      {/* The buttons stay beside the title */}
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex min-h-8.5 flex-wrap items-center gap-2">
            <h3 className="flex min-w-0 items-center gap-2 text-lg font-bold">
              <TypeIcon className="size-5 shrink-0" aria-label={t(`commissions.assignmentTypes.${assignment.type}`)} role="img" />
              <span className="break-words">{assignment.title}</span>
            </h3>
            {!assignment.employee && (
              <Pill className={PILL_MISSING}>
                <UserX className="size-3" />
                {t('commissions.noEmployee')}
              </Pill>
            )}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          {next && (
            <button
              type="button"
              onClick={() => onStep(assignment, next)}
              disabled={busy}
              aria-label={t('commissions.nextStep', { step: t(`commissions.assignmentStatuses.${next}`) })}
              title={t('commissions.nextStep', { step: t(`commissions.assignmentStatuses.${next}`) })}
              className={iconClass}
            >
              <ChevronsRight className="size-4" />
            </button>
          )}
          <Link
            to={adminPath(`/commissies/${commission.id}/opdrachten/${assignment.id}/bewerken`)}
            aria-label={t('clients.edit')}
            title={t('clients.edit')}
            className={iconClass}
          >
            <Pencil className="size-4" />
          </Link>
        </div>
      </div>

      <Conflicts assignment={assignment} />

      {/* What it is and when, beside the answer or how far it is (stacked when the card is narrow) */}
      <div className="grid gap-5 @3xl:grid-cols-2 @3xl:items-start">
        {/* When, delivery and description, split by lines as in the details above */}
        <div className="divide-y divide-neutral-100 admin-dark:divide-neutral-700 [&>*]:py-2.5 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
          {/* When and who, beside its money when there's room */}
          <div className="grid gap-x-6 gap-y-2.5 @[25rem]:grid-cols-[minmax(0,1fr)_12.5rem] @lg:grid-cols-[minmax(0,1fr)_13rem]">
            <div className="divide-y divide-neutral-100 admin-dark:divide-neutral-700 [&>*]:py-2.5 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
              <ul className="flex flex-col gap-1">
                {assignment.periods.map((period) => (
                  <li key={period.id} className="text-sm font-medium">
                    {formatPeriod(period, i18n.language)}
                  </li>
                ))}
              </ul>
              {assignment.deliveryDue && <Delivery assignment={assignment} />}
              {assignment.employee && (
                <p className="flex items-center gap-2 text-sm font-medium">
                  <User className="size-4 shrink-0 text-neutral-500 admin-dark:text-neutral-400" />
                  {`${assignment.employee.name} ${assignment.employee.lastname ?? ''}`.trim()}
                </p>
              )}
            </div>
            <div className="border-t border-neutral-100 pt-2.5 @[25rem]:border-0 @[25rem]:pt-0 admin-dark:border-neutral-700">
              <JobMoney assignment={assignment} commission={commission} unpaid={employees?.find((e) => e.id === assignment.employee?.id)?.unpaid} />
            </div>
          </div>
          {assignment.description && <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-600 admin-dark:text-neutral-300">{assignment.description}</p>}
        </div>
        {planned ? (
          <AnswerCard saved={assignment} employeeId={assignment.employee?.id ?? ''} employees={assignment.employee ? [assignment.employee] : []} />
        ) : (
          <div className="rounded-item bg-neutral-50 px-3 py-2.5 @[26rem]:px-1 @lg:px-3 admin-dark:bg-neutral-900/50">
            <Tracking assignment={assignment} />
          </div>
        )}
      </div>
    </article>
  );
}

/**
 * A new assignment, as a card below the others: saved, it joins them. The
 * commission's first one from a request starts with the requested days.
 */
function NewAssignmentCard({ commission, onDone }) {
  const fromRequest = commission.requestId && !commission.assignments.length;
  const { data: request, error } = useSWR(fromRequest ? `requests/${commission.requestId}` : null, api.getById);
  if (fromRequest && !request && !error) return <Loader />;
  return <NewAssignmentForm commission={commission} request={request} onDone={onDone} />;
}

function NewAssignmentForm({ commission, request, onDone }) {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [values, setValues] = useState(() => ({ ...assignmentToValues(null), periods: request ? periodsFromRequest(request) : [newPeriod()] }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check } = useFieldErrors(assignmentErrors, values);
  useUnsavedValues(values);
  const confirmLeave = useConfirmLeave();
  // Into view when it opens, ready to type its title
  const ref = useRef(null);
  useEffect(() => {
    ref.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    ref.current.querySelector('#new-assignment-title')?.focus({ preventScroll: true });
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setSaving(true);
    setError(null);
    try {
      await api.post(`commissions/${commission.id}/assignments`, { arg: assignmentToInput(values) });
      await mutate(isAffectedKey, undefined, { revalidate: true });
      onDone();
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  return (
    <form ref={ref} onSubmit={submit} noValidate className="flex scroll-mt-6 flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{t('commissions.newAssignment')}</h2>
        <div className="flex gap-2">
          <button type="button" onClick={async () => (await confirmLeave()) && onDone()} className={secondaryClass}>
            {t('clients.cancel')}
          </button>
          <button type="submit" disabled={saving} className="cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70">
            {saving ? t('settings.saving') : t('clients.save')}
          </button>
        </div>
      </div>
      {error && <ErrorMessage error={error} />}
      <AssignmentFields values={values} onChange={setValues} errors={errors} idPrefix="new-assignment" destination={commission.location} />
    </form>
  );
}

/** One commission: its details and assignments. */
/**
 * Who goes to the commission, for its map: each person on a job that isn't
 * cancelled, once. Without their travel data (editors) nobody: home
 * addresses are for those who set fees.
 */
function travellersOf(commission, employees) {
  const travellers = [];
  const missing = [];
  const seen = new Set();
  for (const { employee, status } of commission.assignments) {
    if (!employee || status === 'cancelled' || seen.has(employee.id)) continue;
    seen.add(employee.id);
    const option = employees?.find((e) => e.id === employee.id);
    if (!option?.travel) continue;
    const name = `${employee.name} ${employee.lastname}`;
    if (hasPoint(option.travel)) {
      travellers.push({ id: employee.id, name, colour: photographerHex(employees, employee.id), from: option.travel });
    } else {
      missing.push(name);
    }
  }
  return { travellers, missing };
}

export default function CommissionPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { id } = useParams();
  const adminPath = useAdminPath();
  const { mutate } = useSWRConfig();
  const { data: commission, error } = useSWR(`commissions/${id}`, api.getById);
  // With their addresses and rates for administrators and managers: the routes
  const { data: employees } = useSWR('commissions/employees', api.getAll);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  // A new assignment being filled in, below the others
  const [adding, setAdding] = useState(false);

  if (error?.response?.status === 404) return <Navigate replace to={adminPath('/commissies')} />;
  if (error) return <div className="p-6"><ErrorMessage error={error} /></div>;
  if (!commission) return <Loader />;

  const run = async (action) => {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      await mutate(isAffectedKey, undefined, { revalidate: true });
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  };

  const toStep = (assignment, status) => run(() => api.patch('commissions/assignments', { arg: { id: assignment.id, status } }));

  const date = (value) => new Date(value).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' });
  const money = (amount) => formatMoney(amount, i18n.language);
  const result = resultOf(commission, employees);
  // Without any of these only its money is shown (a map comes with a location)
  const hasInfo = Boolean(commission.description || commission.location || commission.requestId);

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-col gap-6 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold">
                <span className="break-words">{commission.title}</span>
                <Badge status={commission.status}>{t(`commissions.statuses.${commission.status}`)}</Badge>
                <Pill className={PILL_CATEGORY}>{t(`commissions.categories.${commission.category}`)}</Pill>
              </h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-500 admin-dark:text-neutral-400">
                <Link to={adminPath(`/klanten/${commission.client.id}`)} className={`flex items-center gap-1.5 ${linkClass}`}><Building2 className="size-3.5" />{commission.client.name}</Link>
                {commission.firstStart && <span>{formatSpan(commission.firstStart, commission.lastEnd, i18n.language)}</span>}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {/* Booked in a closed quarter: no jobs added */}
            {!commission.locked && (
              <button type="button" onClick={() => setAdding(true)} disabled={adding} className={secondaryClass}>
                <Plus className="size-4" />
                {t('commissions.addAssignment')}
              </button>
            )}
            <Link to={adminPath(`/commissies/${commission.id}/bewerken`)} className={secondaryClass}>
              <Pencil className="size-4" />
              {t('clients.edit')}
            </Link>
          </div>
        </div>

        {/* What and where, its money (narrower) and the map of the place (when it
            has one); the map goes below when there's no room for three */}
        <div className={`grid gap-x-8 gap-y-6 ${hasInfo ? 'md:grid-cols-[minmax(0,1fr)_17rem]' : 'md:max-w-68'} ${hasPoint(commission.location) ? 'xl:grid-cols-[minmax(0,1fr)_17rem_minmax(0,1fr)]' : ''}`}>
          {hasInfo && (
            <div className="min-w-0">
              <dl className="divide-y divide-neutral-100 admin-dark:divide-neutral-700 [&>*:first-child]:pt-0">
                <Row label={t('commissions.fields.description')}>{commission.description && <span className="whitespace-pre-line">{commission.description}</span>}</Row>
                <Row label={t('commissions.fields.location')}>
                  {commission.location && (
                    <span className="flex items-start gap-1.5"><MapPin className="mt-1 size-3.5 shrink-0 text-neutral-400" />{formatLocation(commission.location)}</span>
                  )}
                </Row>
                <Row label={t('commissions.request')}>
                  {commission.requestId && (
                    <Link to={adminPath(`/aanvragen/${commission.requestId}`)} className={`inline-flex items-center gap-1.5 ${linkClass}`}>
                      <Inbox className="size-3.5" />
                      {t('commissions.viewRequest')}
                    </Link>
                  )}
                </Row>
              </dl>
              {/* Left out for now: who added it and when (clients.createdBy, from
                commission.createdBy and createdAt) */}
            </div>
          )}
          <dl className="divide-y divide-neutral-100 self-start admin-dark:divide-neutral-700 [&>*:first-child]:pt-0">
            {!result.none && (
              <>
                <MoneyRow label={t('commissions.fields.revenue')}>{money(result.revenue)}</MoneyRow>
                <MoneyRow label={t('commissions.fields.fee')} note={result.open > 0 && t('commissions.feesOpen', { count: result.open })}>
                  {money(result.fees - result.travel)}
                </MoneyRow>
                <MoneyRow label={t('commissions.fields.travelFee')}>{money(result.travel)}</MoneyRow>
                <MoneyRow label={t('commissions.fields.profit')}>
                  <span className={`font-semibold ${result.profit < 0 ? 'text-red-700 admin-dark:text-red-300' : GREEN_TEXT}`}>{money(result.profit)}</span>
                </MoneyRow>
              </>
            )}
            <MoneyRow label={t('commissions.fields.invoiceNumber')}>{commission.invoiceNumber}</MoneyRow>
            <MoneyRow label={t('commissions.fields.payment')}>
              <Badge status={{ open: 'offer', invoiced: 'shot', paid: 'done' }[paymentOf(commission)]}>
                {t(`commissions.payments.${paymentOf(commission)}`, { date: date(commission.paidAt ?? commission.invoicedAt ?? Date.now()) })}
              </Badge>
            </MoneyRow>
          </dl>
          {hasPoint(commission.location) && (
            <div className="min-w-0 md:col-span-2 xl:col-span-1">
              <Suspense fallback={<div className="h-64 animate-pulse rounded-item bg-neutral-100 admin-dark:bg-neutral-900 xl:h-full" />}>
                <RouteMap destination={commission.location} {...travellersOf(commission, employees)} className="h-full min-h-64 w-full" />
              </Suspense>
            </div>
          )}
        </div>
      </section>

      {commission.locked && (
        // Booked in a closed quarter: its prices, days, status and invoice stay
        <p className="flex items-start gap-2 rounded-item bg-amber-50 p-3 text-sm text-amber-800 admin-dark:bg-amber-500/10 admin-dark:text-amber-300">
          <Lock className="mt-0.5 size-4 shrink-0" />
          {t('fiscal.commissionLocked', { quarter: `Q${Math.ceil(Number(commission.bookedOn.slice(5, 7)) / 3)} ${commission.bookedOn.slice(0, 4)}` })}
        </p>
      )}
      <ErrorMessage error={actionError} />

      {/* The jobs, two by two on a wide screen */}
      {commission.assignments.length > 0 && (
        <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
          {commission.assignments.map((assignment) => (
            <AssignmentCard key={assignment.id} assignment={assignment} commission={commission} employees={employees} onStep={toStep} busy={busy} />
          ))}
        </div>
      )}
      {adding && <NewAssignmentCard commission={commission} onDone={() => setAdding(false)} />}
      {!commission.assignments.length && !adding && (
        <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-neutral-300 admin-dark:border-neutral-600 p-8 text-center">
          <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">
            {commission.requestId ? t('commissions.noAssignmentsFromRequest') : t('commissions.noAssignments')}
          </p>
          <button type="button" onClick={() => setAdding(true)} className="flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400">
            <Plus className="size-4" />
            {t('commissions.addAssignment')}
          </button>
        </div>
      )}

      {/* What the client asked for, to look up while filling in the jobs */}
      {commission.requestId && <RequestPanel id={commission.requestId} />}
    </div>
  );
}
