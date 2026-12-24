import { Fragment, lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { AlertTriangle, Ban, Building2, CalendarDays, ChevronDown, ChevronsRight, MapPin, Loader2, Pencil, Plus, Sparkles, Tag, User, UserSearch, UserX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import AssignmentFields from '../components/assignment-fields.jsx';
import AnswerCard from '../components/answer-card.jsx';
import AutoMark from '../components/auto-mark.jsx';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import RequestPanel from '../components/request-panel.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { useAuth } from '../contexts/auth.js';
import { canAssign } from '../roles.js';
import { useConfirmLeave, useUnsavedValues } from '../contexts/unsaved.js';
import {
  ASSIGNMENT_TYPE_ICONS,
  assignmentErrors,
  assignmentToInput,
  assignmentToValues,
  formatLocation,
  formatMoney,
  formatHours,
  formatPeriod,
  formatSpan,
  hoursAreEnough,
  newPeriod,
  photographerHex,
  statusClass,
  stepsOf,
  chargedTravelOf,
  resultOf,
} from '../commissions.js';
import { useFieldErrors } from '../validation.js';
import { GREEN_TEXT, RED_TEXT } from '../tones.js';

// The map only loads with this screen
const RouteMap = lazy(() => import('../components/route-map.jsx'));

const secondaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60';
// The same, round with only an icon
const iconClass = `${secondaryClass} size-8.5 shrink-0 justify-center p-0!`;
// A job, inside the commission's card: only its background sets it apart
const jobClass = 'rounded-item bg-neutral-100/80 p-4 sm:p-5 admin-dark:bg-neutral-900/60';
const linkClass = 'text-gold-200 underline-offset-2 hover:underline';
const isAffectedKey = (key) => typeof key === 'string' && ['commissions', 'clients'].some((prefix) => key.startsWith(prefix));

const hasPoint = (location) => location?.latitude !== null && location?.latitude !== undefined && location?.longitude !== null;

// The kind of work: outlined, so it doesn't read as a status
const PILL_CATEGORY = 'border border-neutral-200 text-neutral-700 admin-dark:border-neutral-600 admin-dark:text-neutral-200';
// Something that still has to be filled in
const PILL_MISSING = 'bg-amber-50 text-amber-700 admin-dark:bg-amber-950/40 admin-dark:text-amber-300';

function Pill({ className, children }) {
  return <span className={`flex items-center gap-1 rounded-full px-3 py-0.5 text-sm font-medium ${className}`}>{children}</span>;
}

/** A place on one line, or without room for that its name above its address. */
function Place({ location }) {
  const address = formatLocation({ ...location, name: null });
  const whole = formatLocation(location);
  const name = address && whole.endsWith(address) ? whole.slice(0, -address.length).trim() : '';
  const partClass = 'inline-block sm:whitespace-nowrap';
  return name ? <><span className={partClass}>{name}</span> <span className={partClass}>{address}</span></> : <span className={partClass}>{whole}</span>;
}

/**
 * Short facts in rows of two ([label, icon, value]), each on one line: a long
 * one (who, where) with a short one (what, when) at its right, all of those
 * as wide as `shortWidth` (30% at least) so they line up. Without room for both, the short
 * one goes below; one that `breaks` (a place) first splits in two. A fact without a value is left out.
 */
function Facts({ rows, shortWidth }) {
  return (
    <div className="divide-y divide-neutral-100 text-sm admin-dark:divide-neutral-700">
      {rows.map((row) => row.filter(([, , value]) => value)).filter((row) => row.length).map((row) => (
        <dl key={row[0][0]} className="flex flex-wrap gap-y-2 py-2.5 first:pt-0">
          {row.map(([label, Icon, value, breaks], i) => (
            <div key={label} className={`flex items-start gap-2 ${i ? 'flex-auto' : `pr-3 ${breaks ? 'flex-[999_1_auto] sm:flex-[999_1_min-content]' : 'flex-[999_1_auto]'}`}`} style={i ? { minWidth: `max(30%, min(${shortWidth}, 40%))` } : undefined}>
              <dt className="mt-0.5 shrink-0 text-neutral-400" title={label}>
                <Icon className="size-4" aria-hidden="true" />
                <span className="sr-only">{label}</span>
              </dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
      ))}
    </div>
  );
}

/**
 * A settlement, of the commission or one job: the quoted price (null: not set
 * yet) or, with `jobs`, each job's price by its title, less what each person on it gets (their mileage below their fee), and
 * what's left. With `when` (a job's
 * hours) only those and what's left show, the rest opens below on a click,
 * with a `note` under it. `auto`: the jobs whose price is the agent's.
 */
function Settlement({ revenue, charged = 0, jobs = [], people, profit, profitLabel, when = null, note = null, auto = [] }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const linesId = useId();
  const [open, setOpen] = useState(false);
  const money = (amount) => formatMoney(amount, i18n.language);
  const row = (label, amount, className, labelClass = '') => (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={`min-w-0 truncate ${labelClass}`} title={label}>{label}</dt>
      <dd className={`shrink-0 whitespace-nowrap tabular-nums ${className}`}>{amount}</dd>
    </div>
  );
  const muted = 'text-neutral-500 admin-dark:text-neutral-400';
  const missing = 'text-amber-700 admin-dark:text-amber-300';

  const lines = (
    <>
      {(jobs.length ? jobs : [{ id: 'quote', title: t('commissions.fields.quotePrice'), amount: revenue, charged }]).map(({ id, title, amount, charged }) => (
        <div key={id} className="flex flex-col gap-0.5">
          {amount === null ? row(title, t('commissions.notSet'), missing) : row(title, <><AutoMark show={auto.includes(id)} className="mr-1.5" />{money(amount)}</>, 'font-semibold')}
          {/* Its mileage, paid back by the client */}
          {charged > 0 && row(t('commissions.fields.travelFee'), `+ ${money(charged)}`, 'text-xs', `pl-3 text-xs ${muted}`)}
        </div>
      ))}
      {people.map(({ id, name, fee, travel, open }) => (
        <div key={id ?? 'none'} className="flex flex-col gap-0.5">
          {fee || !open
            ? row(name ?? t('commissions.noEmployeeYet'), `− ${money(fee)}`, RED_TEXT)
            : row(name, t('commissions.notSet'), missing)}
          {travel > 0 && row(t('commissions.fields.travelFee'), `− ${money(travel)}`, `text-xs ${RED_TEXT}`, `pl-3 text-xs ${muted}`)}
          {fee > 0 && open > 0 && <p className="text-xs text-amber-700 admin-dark:text-amber-300">{t('commissions.feesOpen', { count: open })}</p>}
        </div>
      ))}
    </>
  );

  if (when) {
    return (
      <div className="text-sm">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={linesId}
          title={profitLabel}
          className="group flex w-full cursor-pointer items-start justify-between gap-3 rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-gold-300"
        >
          <span className="flex min-w-0 items-start gap-1 font-medium">
            {when}
            <ChevronDown className={`mt-0.5 size-4 shrink-0 text-neutral-400 transition group-hover:text-neutral-700 admin-dark:group-hover:text-neutral-200 ${open ? 'rotate-180' : ''}`} />
          </span>
          <span className={`shrink-0 whitespace-nowrap tabular-nums ${profit === null ? muted : `text-base leading-5 font-bold ${profit < 0 ? RED_TEXT : GREEN_TEXT}`}`}>
            <span className="sr-only">{profitLabel} </span>
            {profit === null ? '—' : money(profit)}
          </span>
        </button>
        <div id={linesId} hidden={!open} className="mt-2 flex-col gap-2 not-[[hidden]]:flex">
          <dl className="flex flex-col gap-2">{lines}</dl>
          {note && <div className={`text-xs ${muted}`}>{note}</div>}
        </div>
      </div>
    );
  }
  return (
    <dl className="flex min-w-0 flex-col gap-2 self-start text-sm">
      {lines}
      <div className="border-t border-neutral-300 pt-2 admin-dark:border-neutral-600">
        {profit === null
          ? row(profitLabel, '—', muted, 'font-semibold')
          : row(profitLabel, money(profit), `text-base font-bold ${profit < 0 ? RED_TEXT : GREEN_TEXT}`, 'font-semibold')}
      </div>
    </dl>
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
/**
 * What a job costs the client, what goes to the employee (mileage included)
 * and what's left, counted as in the commission's own totals: of what's
 * cancelled or declined a fee counts only when it was paid. Without one, a
 * lost commission's job shows just its price. What's missing says so.
 */
function JobMoney({ assignment, commission, unpaid, when }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { fee, travelFee, employee, feePaidAt } = assignment;
  const off = ['cancelled', 'declined'].includes(commission.status);
  const counts = (assignment.status !== 'cancelled' && !off) || Boolean(feePaidAt);
  // Called off with nothing paid: only what it would have cost
  if (off && !counts) {
    return (
      <dl className="flex items-start justify-between gap-3 text-sm text-neutral-500 admin-dark:text-neutral-400">
        <dt className="min-w-0 font-medium">{when}<span className="sr-only">, {t('commissions.fields.quotePrice')}</span></dt>
        <dd className="whitespace-nowrap tabular-nums">{assignment.amount === null ? '—' : formatMoney(assignment.amount, i18n.language)}</dd>
      </dl>
    );
  }
  const revenue = off ? 0 : assignment.amount;
  const charged = off ? 0 : chargedTravelOf(assignment);
  const fees = counts ? (fee ?? 0) + (travelFee ?? 0) : 0;
  const open = counts && employee && fee === null && !unpaid ? 1 : 0;
  const people = fees || open ? [{ id: employee?.id ?? null, name: employee && `${employee.name} ${employee.lastname ?? ''}`.trim(), fee: fee ?? 0, travel: travelFee ?? 0, open }] : [];
  const profit = revenue === null ? null : Math.round((revenue + charged - fees) * 100) / 100;

  return <Settlement revenue={revenue} charged={charged} people={people} profit={profit} profitLabel={t('commissions.fields.jobProfit')} when={when} auto={assignment.auto.includes('amount') ? ['quote'] : []} note={assignment.priceBasis && <PriceNote basis={assignment.priceBasis} />} />;
}

/** Where the price the agent set comes from, and what holidays made of it. */
function PriceNote({ basis }) {
  const { t } = useTranslation(ADMIN_NS);
  return (
    <>
      <p>
        {basis.source === 'rates' ? t('commissions.price.rates') : t('commissions.price.history', { count: basis.jobs })}
        {basis.reason && ` ${basis.reason}`}
      </p>
      {basis.holidays.length > 0 && (
        <p>
          {t('commissions.price.holidays', { days: basis.holidays.map((day) => `${day.title} ${day.percentage}%`).join(', '), percentage: basis.percentage })}
        </p>
      )}
    </>
  );
}

/**
 * Who to ask for a job nobody is on yet: the highest in rank who is free.
 * Asked by itself once the client confirms, or now with the button.
 */
function SuggestedEmployee({ assignment, commission, onAsk, busy }) {
  const { t } = useTranslation(ADMIN_NS);
  const { user } = useAuth();
  const { suggested } = assignment;
  const name = `${suggested.name} ${suggested.lastname}`.trim();
  const hint = [
    t(commission.status === 'confirmed' ? 'commissions.suggested.free' : 'commissions.suggested.onConfirm', { name: suggested.name }),
    ...suggested.passed.map((one) => t(`commissions.suggested.${one.reason}`, { name: one.name })),
  ].join(' ');
  return (
    <>
      <span title={hint} className="flex max-w-full items-center gap-1.5 rounded-full border border-dashed border-neutral-300 px-3 py-0.5 text-sm font-medium admin-dark:border-neutral-600">
        <UserSearch className="size-3.5 shrink-0" />
        <span className="min-w-0 truncate">{t('commissions.suggested.label', { name })}</span>
        <span className="sr-only">. {hint}</span>
      </span>
      {canAssign(user?.role) && (
        <button type="button" onClick={() => onAsk(assignment, suggested)} disabled={busy} className="cursor-pointer rounded-full px-2 py-0.5 text-sm font-semibold underline-offset-2 transition hover:underline disabled:opacity-60">
          {t(suggested.id === user?.id ? 'commissions.suggested.self' : 'commissions.suggested.ask')}
        </button>
      )}
    </>
  );
}

/**
 * What the agent did with a website request: still at it, or what is left to
 * ask and what else is worth offering, until the client confirms.
 */
function AgentReport({ commission, onAdd, busy }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { agent } = commission;
  if (!agent || !['new', 'offer'].includes(commission.status)) return null;
  if (agent.status === 'done' && !agent.notes && !agent.upsell.length) return null;
  const muted = 'text-neutral-500 admin-dark:text-neutral-400';

  return (
    <div role="status" className="flex items-start gap-3 rounded-item border border-neutral-200 px-4 py-3 text-sm admin-dark:border-neutral-700">
      {agent.status === 'pending' ? <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-gold-300" /> : <Sparkles className="mt-0.5 size-4 shrink-0 text-gold-300" />}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {agent.status !== 'done' && <p>{t(`commissions.agent.${agent.status}`)}</p>}
        {agent.notes && (
          <p>
            <span className="font-semibold">{t('commissions.agent.toAsk')}</span> {agent.notes}
          </p>
        )}
        {agent.upsell.map((extra) => {
          const Icon = ASSIGNMENT_TYPE_ICONS[extra.type];
          return (
            <div key={extra.type} className="flex items-start gap-2">
              <Icon className="mt-0.5 size-4 shrink-0" aria-label={t(`commissions.assignmentTypes.${extra.type}`)} role="img" />
              <p className="min-w-0 flex-1">
                <span className="font-semibold">{t('commissions.agent.offer', { title: extra.title })}</span>
                {extra.amount !== null && <span className="font-semibold tabular-nums"> · {formatMoney(extra.amount, i18n.language)}</span>}
                <span className={`block ${muted}`}>{extra.reason}</span>
              </p>
              {onAdd && (
                <button type="button" onClick={() => onAdd(extra)} disabled={busy} aria-label={t('commissions.agent.add', { title: extra.title })} title={t('commissions.agent.add', { title: extra.title })} className={iconClass}>
                  <Plus className="size-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// One assignment: what, who, price, its track and trace (its step) and its days
function AssignmentCard({ assignment, commission, employees, onStep, onAsk, busy }) {
  // The day is with the commission above already when the hours say enough
  const formatWhen = hoursAreEnough(commission.assignments) ? formatHours : formatPeriod;
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const TypeIcon = ASSIGNMENT_TYPE_ICONS[assignment.type];
  const steps = stepsOf(assignment.type);
  const when = (
    <span className="flex min-w-0 flex-col gap-1">
      {assignment.periods.length ? assignment.periods.map((period, i) => <span key={period.id}>{formatWhen(period, i18n.language)}<AutoMark show={i === 0 && assignment.auto.includes('periods')} /></span>) : t('myJobs.noDays')}
    </span>
  );
  // Until it's shot: whether they can come; from then on: how far it is (a
  // job goes to 'shot' by itself once its last day is over)
  const planned = assignment.status === 'planned';
  const next = assignment.status === 'cancelled' ? null : steps[steps.indexOf(assignment.status) + 1];

  return (
    <article className={`@container ${jobClass}`}>
      {/* The buttons stay beside the title */}
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex min-h-8.5 flex-wrap items-center gap-2">
            <h3 className="flex min-w-0 items-center gap-2 text-lg font-bold">
              <TypeIcon className="size-5 shrink-0" aria-label={t(`commissions.assignmentTypes.${assignment.type}`)} role="img" />
              <span className="break-words">{assignment.title}<AutoMark show={assignment.auto.includes('title')} /></span>
            </h3>
            {/* Who: until it's shot coloured by their answer */}
            {planned && <AnswerCard pill saved={assignment} employeeId={assignment.employee?.id ?? ''} employees={assignment.employee ? [assignment.employee] : []} />}
            {!planned && assignment.employee && (
              <Pill className={PILL_CATEGORY}>
                <User className="size-3.5" />
                {`${assignment.employee.name} ${assignment.employee.lastname ?? ''}`.trim()}
              </Pill>
            )}
            {!assignment.employee && assignment.suggested && <SuggestedEmployee assignment={assignment} commission={commission} onAsk={onAsk} busy={busy} />}
            {!assignment.employee && !assignment.suggested && (
              <Pill className={PILL_MISSING}>
                <UserX className="size-3.5" />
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

      {/* What it is and when, beside how far it is (stacked when the card is narrow) */}
      <div className={`grid gap-5 ${planned ? '' : '@3xl:grid-cols-2 @3xl:items-start'}`}>
        {/* When and what it leaves (its calculation opens there), and the description */}
        <div className="divide-y divide-neutral-100 admin-dark:divide-neutral-700 [&>*]:py-2.5 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
          <div>
            <JobMoney assignment={assignment} commission={commission} unpaid={employees?.find((e) => e.id === assignment.employee?.id)?.unpaid} when={when} />
          </div>
          {assignment.description && <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-600 admin-dark:text-neutral-300">{assignment.description}<AutoMark show={assignment.auto.includes('description')} /></p>}
        </div>
        {!planned && (
          <div className="rounded-item bg-white px-3 py-2.5 @[26rem]:px-1 @lg:px-3 admin-dark:bg-neutral-800">
            <Tracking assignment={assignment} />
          </div>
        )}
      </div>
    </article>
  );
}

/** A new assignment, as a card below the others: saved, it joins them. */
function NewAssignmentCard({ commission, onDone }) {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [values, setValues] = useState(() => ({ ...assignmentToValues(null), periods: [newPeriod()] }));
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
    <form ref={ref} onSubmit={submit} noValidate className={`flex scroll-mt-4 flex-col gap-4 ${jobClass}`}>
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
  // While the agent is at work on it: looked at again until it's done
  const { data: commission, error } = useSWR(`commissions/${id}`, api.getById, { refreshInterval: (latest) => (latest?.agent?.status === 'pending' ? 3000 : 0) });
  // With their addresses and rates for administrators and managers: the routes
  const { data: employees } = useSWR('commissions/employees', api.getAll);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  // A new assignment being filled in, below the others
  const [adding, setAdding] = useState(false);

  if (error?.response?.status === 404) return <Navigate replace to={adminPath('/commissies')} />;
  if (error) return <div className="p-4"><ErrorMessage error={error} /></div>;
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
  const ask = (assignment, person) => run(() => api.post(`commissions/assignments/${assignment.id}/ask`, { arg: { employeeId: person.id } }));
  // Extra work the agent suggests: on the same days as the first job
  const datedJob = commission.assignments.find((job) => job.periods.length > 0);
  const addExtra = ({ type, title, amount }) =>
    run(() => api.post(`commissions/${commission.id}/assignments`, { arg: { type, title, amount, periods: datedJob.periods.map(({ startAt, endAt }) => ({ startAt, endAt })) } }));

  const result = resultOf(commission, employees);
  const dates = formatSpan(commission.firstStart, hoursAreEnough(commission.assignments) ? null : commission.lastEnd, i18n.language, true);

  return (
    <div className="flex flex-col gap-3 p-4">
      <section className="flex flex-col gap-6 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        {/* The title with its buttons, below it who, when, where and what beside
            the settlement (narrower). The map of the place (when it has one)
            stands beside all of that, or below it when there's no room */}
        <div className={`grid gap-x-8 gap-y-6 ${result.none ? '' : 'lg:grid-cols-[minmax(0,1fr)_17rem]'} ${hasPoint(commission.location) ? `xl:grid-rows-[auto_1fr] ${result.none ? 'xl:grid-cols-2' : 'xl:grid-cols-[minmax(0,1.65fr)_15rem_minmax(0,1fr)]'}` : ''}`}>
          <div className={`flex items-start justify-between gap-4 ${result.none ? '' : 'lg:col-span-2'}`}>
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex min-h-8.5 min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
                <h1 className="min-w-0 break-words text-xl font-bold hyphens-auto sm:text-2xl">{commission.title}<AutoMark show={commission.auto.includes('title')} /></h1>
                <span className={`rounded-full px-3 py-0.5 text-sm font-medium ${statusClass(commission.status)}`}>{t(`commissions.statuses.${commission.status}`)}</span>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" onClick={() => setAdding(true)} disabled={adding} aria-label={t('commissions.addAssignment')} title={t('commissions.addAssignment')} className={iconClass}>
                <Plus className="size-4" />
              </button>
              <Link to={adminPath(`/commissies/${commission.id}/bewerken`)} aria-label={t('clients.edit')} title={t('clients.edit')} className={iconClass}>
                <Pencil className="size-4" />
              </Link>
            </div>
          </div>

          <div className="min-w-0">
            <Facts
              // About as wide as the date with its icon
              shortWidth={`calc(${dates.length * 0.86}ch + 1.5rem)`}
              rows={[
                [
                  [t('commissions.fields.client'), Building2, <Link key="client" to={adminPath(`/klanten/${commission.client.id}`)} className={linkClass}>{commission.client.name}</Link>],
                  [t('commissions.fields.category'), Tag, <Fragment key="category">{t(`commissions.categories.${commission.category}`)}<AutoMark show={commission.auto.includes('category')} /></Fragment>],
                ],
                [
                  [t('commissions.fields.location'), MapPin, commission.location && <Fragment key="location"><Place location={commission.location} /><AutoMark show={commission.auto.includes('location')} /></Fragment>, true],
                  [t('commissions.columns.dates'), CalendarDays, dates],
                ],
              ]}
            />
            {commission.description && <p className="whitespace-pre-line border-t border-neutral-100 pt-3 text-sm leading-relaxed break-words admin-dark:border-neutral-700">{commission.description}<AutoMark show={commission.auto.includes('description')} /></p>}
            {/* Left out for now: who added it and when (clients.createdBy, from
              commission.createdBy and createdAt) */}
          </div>
          {/* Below the map while everything is in one column */}
          {!result.none && (
            <div className="min-w-0 max-lg:order-last">
              <Settlement revenue={result.revenue} jobs={result.jobs} people={result.people} profit={result.profit} profitLabel={t('commissions.fields.profit')} auto={commission.assignments.filter((job) => job.auto.includes('amount')).map((job) => job.id)} />
            </div>
          )}
          {hasPoint(commission.location) && (
            <div className={`min-w-0 xl:row-span-2 xl:row-start-1 ${result.none ? 'xl:col-start-2' : 'lg:col-span-2 xl:col-span-1 xl:col-start-3'}`}>
              <Suspense fallback={<div className="h-64 animate-pulse rounded-item bg-neutral-100 admin-dark:bg-neutral-900 xl:h-full" />}>
                <RouteMap destination={commission.location} {...travellersOf(commission, employees)} className="h-full min-h-64 w-full" />
              </Suspense>
            </div>
          )}
        </div>

        <ErrorMessage error={actionError} />

        <AgentReport commission={commission} onAdd={datedJob && addExtra} busy={busy} />

        {/* Its jobs, two by two on a wide screen */}
        {commission.assignments.length > 0 && (
          <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
            {commission.assignments.map((assignment) => (
              <AssignmentCard key={assignment.id} assignment={assignment} commission={commission} employees={employees} onStep={toStep} onAsk={ask} busy={busy} />
            ))}
          </div>
        )}
        {adding && <NewAssignmentCard commission={commission} onDone={() => setAdding(false)} />}
        {!commission.assignments.length && !adding && (
          <div className="flex flex-col items-center gap-3 rounded-item border border-dashed border-neutral-300 admin-dark:border-neutral-600 p-8 text-center">
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">
              {t('commissions.noAssignments')}
            </p>
            <button type="button" onClick={() => setAdding(true)} className="flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400">
              <Plus className="size-4" />
              {t('commissions.addAssignment')}
            </button>
          </div>
        )}
      </section>

      {/* What the client asked for, to look up while filling in the jobs */}
      {/* Mounted anew once the agent is done: its passages are marked then */}
      {commission.requestId && <RequestPanel key={commission.agent?.status} id={commission.requestId} />}
    </div>
  );
}
