import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Inbox, Palette, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { ASSIGNMENT_TYPE_ICONS, formatTime } from '../commissions.js';
import PhotographerFilter from '../components/photographer-filter.jsx';
import { CALENDAR_ITEM_CLASS, calendarStyle, dayKey, dayLook, daysOf, linesIn, listDayLook, monthFrom, pad, photographerColours, useHeight, weeksOf } from '../calendar.js';
import Select from '../components/select.jsx';
import HoverCard from '../components/hover-card.jsx';

// A job nobody is on yet: grey stripes, like a commission that isn't
// confirmed (statusLook)
const NOBODY = { hex: '#a3a3a3' };
// A request's wished-for day: a grey dashed outline, no background; not a
// job yet
const REQUEST = {
  item: 'border border-dashed border-neutral-400 bg-transparent text-neutral-700 hover:bg-neutral-100 admin-dark:border-neutral-500 admin-dark:text-neutral-200 admin-dark:hover:bg-white/5',
  dot: 'border border-dashed border-neutral-400 bg-transparent admin-dark:border-neutral-500',
};

// How far the commission is: confirmed (or done) in the photographer's
// colour; not yet (new, or an offer) or nobody on it striped in it; declined or cancelled
// grey and struck through
const UNCONFIRMED = ['new', 'offer'];
const OFF = ['declined', 'cancelled'];
const OFF_CLASS = 'bg-neutral-100 text-neutral-500 line-through decoration-neutral-400 hover:bg-neutral-200 admin-dark:bg-white/5 admin-dark:text-neutral-400 admin-dark:hover:bg-white/10';
const stripes = (hex) => ({ backgroundImage: `repeating-linear-gradient(-45deg, ${hex}80 0 5px, ${hex}29 5px 10px)` });
const UNCONFIRMED_CLASS = 'text-neutral-800 hover:brightness-95 admin-dark:text-neutral-100 admin-dark:hover:brightness-125';

/** A job's classes and style for its commission's status, in the photographer's `colour`. */
function statusLook(status, colour) {
  if (OFF.includes(status)) return { className: OFF_CLASS, style: undefined };
  if (UNCONFIRMED.includes(status) || colour === NOBODY) return { className: UNCONFIRMED_CLASS, style: stripes(colour.hex) };
  return { className: CALENDAR_ITEM_CLASS, style: calendarStyle(colour.hex) };
}

// Examples of the confirmed and the off look for the legend, in grey (not
// settled yet gets grey stripes)
const CONFIRMED_LOOK = { className: 'bg-neutral-300 admin-dark:bg-neutral-500', style: undefined };
const OFF_LOOK = { className: 'bg-neutral-100 admin-dark:bg-white/10 border border-neutral-300 admin-dark:border-neutral-600', style: undefined };

// What the calendar shows (?filter=): everything, or what still needs
// work (requests without a commission, new commissions with no offer yet,
// jobs nobody is on), or one kind
const FILTERS = {
  all: () => true,
  todo: ({ kind, item }) => kind === 'request' || item.status === 'new' || (item.employeeId === null && !OFF.includes(item.status)),
  requests: ({ kind }) => kind === 'request',
  new: ({ kind, item }) => kind === 'job' && item.status === 'new',
  offer: ({ kind, item }) => kind === 'job' && item.status === 'offer',
  unstaffed: ({ kind, item }) => kind === 'job' && item.employeeId === null && !OFF.includes(item.status),
  confirmed: ({ kind, item }) => kind === 'job' && ['confirmed', 'delivered', 'done'].includes(item.status),
  off: ({ kind, item }) => kind === 'job' && OFF.includes(item.status),
};
const filterFrom = (value) => (value in FILTERS ? value : 'all');

// What a request is called in the calendar: its company, or who sent it
const requestLabel = (item) => item.companyName || item.name;

/** A request's day: its time and who asked, to the request. */
function RequestItem({ item, day, compact = false }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const starts = item.startAt.slice(0, 10) === day;
  const time = starts ? formatTime(item.startAt, i18n.language) : `– ${formatTime(item.endAt, i18n.language)}`;
  const details = [
    t('commissions.calendarRequest'),
    item.companyName ? `${item.companyName} · ${item.name}` : item.name,
    `${formatTime(item.startAt, i18n.language)} – ${formatTime(item.endAt, i18n.language)}`,
  ];

  return (
    <HoverCard lines={details}>
      <Link
        to={adminPath(`/aanvragen/${item.requestId}`)}
        className={`flex min-w-0 items-center gap-1.5 rounded-md px-1.5 transition-colors ${REQUEST.item} ${compact ? 'py-0.5 text-xs' : 'py-1.5 text-sm'}`}
      >
        <Inbox className="size-3 shrink-0 opacity-70" />
        <span className="shrink-0 tabular-nums opacity-75">{time}</span>
        <span className="truncate font-medium">{requestLabel(item)}</span>
      </Link>
    </HoverCard>
  );
}

/**
 * One assignment on one day: its time, commission and its photographer's
 * colour, to the commission. Jobs of one commission on the same day touch
 * as one block (`edge`: which corners are round); hovering one of a
 * commission's jobs rings all of them (`onLink`).
 */
function CalendarItem({ item, day, colour, compact = false, edge = 'rounded-md', onLink = null, group = null, colourOf = null }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const Icon = ASSIGNMENT_TYPE_ICONS[item.assignmentType];
  const starts = item.startAt.slice(0, 10) === day;
  const ends = daysOf(item).at(-1) === day;
  // The time on its first day; the days after it run on (or end)
  const time = starts ? formatTime(item.startAt, i18n.language) : ends ? `– ${formatTime(item.endAt, i18n.language)}` : t('commissions.allDay');
  const look = statusLook(item.status, colour);
  const details = [
    `${item.commissionTitle} · ${item.clientName}`,
    `${item.assignmentTitle} (${t(`commissions.assignmentTypes.${item.assignmentType}`)})`,
    `${formatTime(item.startAt, i18n.language)} – ${formatTime(item.endAt, i18n.language)}`,
    item.employee ?? t('commissions.noEmployeeYet'),
    t(`commissions.categories.${item.category}`),
    t(`commissions.statuses.${item.status}`),
  ];
  // Folded (a day too full for the whole block): one line for all the
  // commission's jobs that day, a dot per photographer, each job in the card
  if (group) {
    details.splice(
      1,
      4,
      ...group.map((job) => `${formatTime(job.startAt, i18n.language)} ${job.employee ?? t('commissions.noEmployeeYet')}: ${job.assignmentTitle}`),
    );
  }

  return (
    <HoverCard lines={details} accent={colour.hex}>
      <Link
        to={adminPath(`/commissies/${item.commissionId}`)}
        style={look.style}
        onMouseEnter={() => onLink?.(item.commissionId)}
        onMouseLeave={() => onLink?.(null)}
        onFocus={() => onLink?.(item.commissionId)}
        onBlur={() => onLink?.(null)}
        className={`flex min-w-0 items-center gap-1.5 px-1.5 transition ${edge} ${look.className} ${compact ? 'py-0.5 text-xs' : 'py-1.5 text-sm'}`}
      >
        {Icon && !group && <Icon className="size-3 shrink-0 opacity-70" />}
        <span className="shrink-0 tabular-nums opacity-75">{time}</span>
        <span className="truncate font-medium">{item.commissionTitle}</span>
        {group && (
          <span className="ml-auto flex shrink-0 items-center -space-x-0.5 pl-0.5">
            {group.map((job) => (
              <span
                key={job.id}
                style={{ backgroundColor: colourOf(job.employeeId).hex }}
                className="size-2 rounded-full ring-1 ring-white admin-dark:ring-neutral-800"
              />
            ))}
          </span>
        )}
      </Link>
    </HoverCard>
  );
}

/**
 * Commissies > Kalender: every assignment's days in a month, coloured and
 * sorted by who does it, with the days new booking requests ask for. A click
 * on a day starts a new commission on it. On a phone, a list of the days that
 * have something.
 */
export default function CommissionCalendarPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const navigate = useNavigate();
  const { data: team } = useSWR('commissions/employees', api.getAll);
  const [searchParams, setSearchParams] = useSearchParams();
  const month = monthFrom(searchParams.get('maand'));
  const filter = filterFrom(searchParams.get('filter'));
  // Only the jobs of these photographers (?fotografen=21,22); none: everyone
  const chosen = (searchParams.get('fotografen') ?? '').split(',').filter((id) => /^\d+$/.test(id)).map(Number);
  // The month and the filters in the address, without the defaults
  const show = (maand, nextFilter = filter, nextChosen = chosen) =>
    setSearchParams({ ...(maand && { maand }), ...(nextFilter !== 'all' && { filter: nextFilter }), ...(nextChosen.length && { fotografen: nextChosen.join(',') }) });
  const ofPhotographers = ({ kind, item }) => !chosen.length || (kind === 'job' && chosen.includes(item.employeeId));
  const weeks = weeksOf(month);
  const from = dayKey(weeks[0][0]);
  const to = dayKey(weeks.at(-1)[6]);
  // On a desktop the weeks share the screen's height; as many items per day as fit
  const [weekRef, weekHeight] = useHeight();
  const lines = linesIn(weekHeight);
  const { data, error, isLoading } = useSWR(`commissions/calendar?from=${from}&to=${to}`, api.getById, { keepPreviousData: true });

  const go = (months) => {
    const next = new Date(month.getFullYear(), month.getMonth() + months, 1);
    show(`${next.getFullYear()}-${pad(next.getMonth() + 1)}`);
  };
  const today = dayKey(new Date());

  // Each photographer's colour (as on the maps); nobody yet: grey
  const hexOf = photographerColours(team ?? [], data?.items ?? []);
  const colourOf = (employeeId) => (employeeId === null ? NOBODY : { hex: hexOf(employeeId) });
  // Each day's jobs, by photographer (nobody yet last), then by start; then
  // the requests
  const jobs = [...(data?.items ?? [])].sort(
    (a, b) =>
      (a.employee === null) - (b.employee === null) ||
      (a.employee ?? '').localeCompare(b.employee ?? '', i18n.language) ||
      a.startAt.localeCompare(b.startAt),
  );
  const entries = [...jobs.map((item) => ({ kind: 'job', item })), ...(data?.requests ?? []).map((item) => ({ kind: 'request', item }))];
  // How many each filter has over all time, whatever month is shown: the
  // calendar of every day there is (until it's loaded, the weeks shown)
  const { data: everything } = useSWR('commissions/calendar?from=1970-01-01&to=2999-12-31', api.getById);
  const allEntries = everything ? [...everything.items.map((item) => ({ kind: 'job', item })), ...everything.requests.map((item) => ({ kind: 'request', item }))] : entries;
  const counts = Object.fromEntries(Object.entries(FILTERS).map(([name, test]) => [name, allEntries.filter(ofPhotographers).filter(test).length]));
  const byDay = {};
  for (const entry of entries.filter(ofPhotographers).filter(FILTERS[filter])) {
    for (const day of daysOf(entry.item)) (byDay[day] ??= []).push(entry);
  }
  // A day's jobs of one commission next to each other (where the first of
  // them is), by start time, so they can touch as one block
  for (const day of Object.keys(byDay)) {
    const list = byDay[day];
    const firstAt = new Map();
    list.forEach((entry, i) => entry.kind === 'job' && !firstAt.has(entry.item.commissionId) && firstAt.set(entry.item.commissionId, i));
    const at = (entry, i) => (entry.kind === 'job' ? firstAt.get(entry.item.commissionId) : i);
    byDay[day] = list.map((entry, i) => [entry, i]).sort(([x, i], [y, j]) => at(x, i) - at(y, j) || x.item.startAt.localeCompare(y.item.startAt) || i - j).map(([entry]) => entry);
  }
  // Commissions with more than one job: hovering one rings all of them
  const jobCount = {};
  for (const item of jobs) jobCount[item.commissionId] = (jobCount[item.commissionId] ?? 0) + 1;
  const [linkedCommission, setLinkedCommission] = useState(null);
  const EDGES = { only: 'rounded-md', first: 'rounded-t-md', middle: '', last: 'rounded-b-md' };
  // A day's entries in runs: a commission's jobs that follow each other
  // are one run (one block), anything else a run of its own
  const runsOf = (list) => {
    const runs = [];
    for (const entry of list) {
      const last = runs.at(-1);
      if (entry.kind === 'job' && last?.[0].kind === 'job' && last[0].item.commissionId === entry.item.commissionId) last.push(entry);
      else runs.push([entry]);
    }
    return runs;
  };
  // What fits in a cell of `lines` lines: whole blocks if they can, else the
  // biggest blocks folded into one line each until it fits, so every
  // commission keeps its place; only when even that is too much, the last
  // ones go under "+N andere"
  const fit = (runs, lines) => {
    const folded = new Set();
    const used = () => runs.reduce((sum, run) => sum + (folded.has(run) ? 1 : run.length), 0);
    for (const run of [...runs].filter((r) => r.length > 1).sort((x, y) => y.length - x.length)) {
      if (used() <= lines) break;
      folded.add(run);
    }
    if (used() <= lines) return { shown: runs, hidden: [], folded };
    return { shown: runs.slice(0, Math.max(0, lines - 1)), hidden: runs.slice(Math.max(0, lines - 1)), folded };
  };
  // Runs drawn: a block touching, round at the top of the first and the
  // bottom of the last; a folded one as one line
  const renderRuns = (runs, day, compact, folded = new Set()) =>
    runs.map((run) => {
      const [{ kind, item }] = run;
      if (kind === 'request') return <RequestItem key={`r${item.requestId}-${item.startAt}`} item={item} day={day} compact={compact} />;
      const linkable = jobCount[item.commissionId] > 1;
      const ring = linkable && linkedCommission === item.commissionId ? 'ring-2 ring-neutral-900 admin-dark:ring-white' : '';
      const onLink = linkable ? setLinkedCommission : null;
      if (folded.has(run)) {
        return (
          <div key={`c${item.commissionId}-${item.id}`} className={`flex min-w-0 flex-col rounded-md ${ring}`}>
            <CalendarItem item={item} day={day} colour={colourOf(item.employeeId)} compact={compact} onLink={onLink} group={run.map((entry) => entry.item)} colourOf={colourOf} />
          </div>
        );
      }
      return (
        <div key={`c${item.commissionId}-${item.id}`} className={`flex min-w-0 flex-col rounded-md ${ring}`}>
          {run.map(({ item: job }, i) => (
            <CalendarItem
              key={job.id}
              item={job}
              day={day}
              colour={colourOf(job.employeeId)}
              compact={compact}
              edge={EDGES[run.length === 1 ? 'only' : i === 0 ? 'first' : i === run.length - 1 ? 'last' : 'middle']}
              onLink={onLink}
            />
          ))}
        </div>
      );
    });
  const nameOf = ({ kind, item }) => (kind === 'request' ? requestLabel(item) : item.commissionTitle);
  // The legend's dropdown: closes on a click elsewhere or Escape
  const [legendOpen, setLegendOpen] = useState(false);
  const legendRef = useRef(null);
  useEffect(() => {
    if (!legendOpen) return undefined;
    const close = (event) => {
      if (event.type === 'keydown' ? event.key === 'Escape' : !legendRef.current?.contains(event.target)) setLegendOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [legendOpen]);

  // The photographers this month, for the legend
  const photographers = [...new Map(jobs.filter((item) => item.employeeId !== null).map((item) => [item.employeeId, item.employee])).entries()];
  const hasNobody = jobs.some((item) => item.employeeId === null);
  const hasRequests = (data?.requests ?? []).length > 0;
  // Which of the three looks this month has, for the legend
  const shownLooks = new Set(jobs.map((item) => (OFF.includes(item.status) ? 'off' : UNCONFIRMED.includes(item.status) ? 'unconfirmed' : 'confirmed')));
  const newOn = (day) => adminPath(`/commissies/nieuw?dag=${day}`);
  const inMonth = (date) => date.getMonth() === month.getMonth();
  const monthDays = weeks.flat().filter((date) => inMonth(date) && byDay[dayKey(date)]);
  const weekdays = weeks[0].map((date) => date.toLocaleDateString(i18n.language, { weekday: 'short' }));

  const buttonClass =
    'flex size-8.5 cursor-pointer items-center justify-center rounded-full border border-neutral-200 admin-dark:border-neutral-700 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10';

  return (
    <div className="flex flex-col gap-4 p-6 lg:h-full">
      <section className="flex shrink-0 flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t('commissions.calendar')}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Which colour is who and what the looks mean: behind a button */}
            <div ref={legendRef} className="relative">
              <button
                type="button"
                onClick={() => setLegendOpen((open) => !open)}
                aria-expanded={legendOpen}
                aria-controls="calendar-legend"
                className="flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
              >
                <Palette className="size-4" />
                {t('commissions.showLegend')}
                <ChevronDown className={`size-4 transition-transform ${legendOpen ? 'rotate-180' : ''}`} />
              </button>
              {legendOpen && (
                <ul id="calendar-legend" className="absolute left-0 top-full z-30 mt-2 flex w-72 flex-col gap-2 rounded-card border border-neutral-200 bg-white p-4 text-sm shadow-lg admin-dark:border-neutral-700 admin-dark:bg-neutral-800" aria-label={t('commissions.calendarLegend')}>
                  {/* How far each commission is, in grey: confirmed, not settled
                      yet (nobody on it, or new or an offer: the same stripes),
                      declined or cancelled */}
                  {shownLooks.has('confirmed') && (
                    <li className="flex items-center gap-1.5">
                      <span style={CONFIRMED_LOOK.style} className={`h-3.5 w-6 shrink-0 rounded ${CONFIRMED_LOOK.className}`} aria-hidden="true" />
                      {t('commissions.calendarLooks.confirmed')}
                    </li>
                  )}
                  {(hasNobody || shownLooks.has('unconfirmed')) && (
                    <li className="flex items-center gap-1.5">
                      <span style={stripes('#8a8a8a')} className="h-3.5 w-6 shrink-0 rounded" aria-hidden="true" />
                      {t('commissions.calendarLooks.notSettled')}
                    </li>
                  )}
                  {shownLooks.has('off') && (
                    <li className="flex items-center gap-1.5">
                      <span style={OFF_LOOK.style} className={`h-3.5 w-6 shrink-0 rounded ${OFF_LOOK.className}`} aria-hidden="true" />
                      {t('commissions.calendarLooks.off')}
                    </li>
                  )}
                  {hasRequests && (
                    <li className="flex items-center gap-1.5">
                      <span className={`h-3.5 w-6 shrink-0 rounded ${REQUEST.dot}`} aria-hidden="true" />
                      {t('commissions.calendarRequests')}
                    </li>
                  )}
                  {/* The photographers, their dot centred under the bars above */}
                  {photographers.map(([id, name]) => (
                    <li key={id} className="flex items-center gap-1.5">
                      <span className="flex w-6 shrink-0 justify-center" aria-hidden="true">
                        <span style={{ backgroundColor: colourOf(id).hex }} className="size-2.5 rounded-full" />
                      </span>
                      {name}
                    </li>
                  ))}
                  {!photographers.length && !hasNobody && !hasRequests && <li className="text-neutral-500 admin-dark:text-neutral-400">{t('commissions.nothingThisMonth')}</li>}
                </ul>
              )}
            </div>
            {/* What's shown: everything, what needs work, or one kind (with how many) */}
            <Select look="pill" value={filter} onChange={(value) => show(searchParams.get('maand'), value)} aria-label={t('commissions.calendarFilter')} options={Object.keys(FILTERS).map((name) => ({ value: name, label: `${t(`commissions.calendarFilters.${name}`)}${name === 'all' ? '' : ` (${counts[name]})`}` }))} />
            {/* Only some photographers: search and add them */}
            <PhotographerFilter value={chosen} onChange={(next) => show(searchParams.get('maand'), filter, next)} employees={team ?? []} colourOf={hexOf} />
            {/* The month: back, which, forward, this month; together on one line */}
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => go(-1)} aria-label={t('commissions.previousMonth')} title={t('commissions.previousMonth')} className={buttonClass}>
                <ChevronLeft className="size-4" />
              </button>
              <h2 className="min-w-36 text-center font-semibold capitalize" aria-live="polite">
                {month.toLocaleDateString(i18n.language, { month: 'long', year: 'numeric' })}
              </h2>
              <button type="button" onClick={() => go(1)} aria-label={t('commissions.nextMonth')} title={t('commissions.nextMonth')} className={buttonClass}>
                <ChevronRight className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => show(null)}
                className="ml-1 cursor-pointer rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
              >
                {t('commissions.thisMonth')}
              </button>
            </div>
          </div>
        </div>

      </section>

      <ErrorMessage error={error} />

      {isLoading && !data ? (
        <Loader />
      ) : (
        <>
          {/* The month, from md up */}
          <section className="hidden overflow-hidden rounded-card bg-white admin-dark:bg-neutral-800 shadow-sm md:flex md:flex-col lg:min-h-fit lg:flex-1">
            <div className="grid grid-cols-7 border-b border-neutral-200 admin-dark:border-neutral-700">
              {weekdays.map((name) => (
                <p key={name} className="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wider text-neutral-500 admin-dark:text-neutral-400">{name}</p>
              ))}
            </div>
            {weeks.map((week, i) => (
              <div key={dayKey(week[0])} ref={i === 0 ? weekRef : undefined} className="grid min-h-28 grid-cols-7 border-b lg:flex-1 border-neutral-100 last:border-b-0 admin-dark:border-neutral-700/60">
                {week.map((date) => {
                  const key = dayKey(date);
                  const { shown, hidden, folded } = fit(runsOf(byDay[key] ?? []), lines);
                  return (
                    <div
                      key={key}
                      // A click on the day itself (not on one of its items) starts a commission on it
                      onClick={(e) => {
                        if (!e.target.closest('a')) navigate(newOn(key));
                      }}
                      className={`group flex min-w-0 cursor-pointer flex-col gap-1 overflow-hidden border-r border-neutral-100 p-1.5 transition-colors last:border-r-0 hover:bg-neutral-50 admin-dark:border-neutral-700/60 admin-dark:hover:bg-white/5 ${dayLook(key, today, inMonth(date)).cell}`}
                    >
                      <div className="flex items-center justify-between">
                        <Link
                          to={newOn(key)}
                          aria-label={t('commissions.newOnDay', { date: date.toLocaleDateString(i18n.language, { day: 'numeric', month: 'long' }) })}
                          title={t('commissions.newOnDay', { date: date.toLocaleDateString(i18n.language, { day: 'numeric', month: 'long' }) })}
                          className="flex size-6 items-center justify-center rounded-full text-neutral-500 opacity-0 transition group-hover:opacity-100 hover:bg-neutral-100 focus-visible:opacity-100 admin-dark:text-neutral-400 admin-dark:hover:bg-white/10"
                        >
                          <Plus className="size-3.5" />
                        </Link>
                        <span
                          className={`flex size-6 items-center justify-center rounded-full text-xs tabular-nums ${
                            dayLook(key, today, inMonth(date)).number
                          }`}
                        >
                          {date.getDate()}
                        </span>
                      </div>
                      {renderRuns(shown, key, true, folded)}
                      {hidden.length > 0 && (
                        <p className="px-1.5 text-xs text-neutral-500 admin-dark:text-neutral-400" title={hidden.map((run) => nameOf(run[0])).join('\n')}>
                          {t('commissions.more', { count: hidden.length })}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </section>

          {/* On a phone: the days that have something */}
          <section className="flex flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-4 shadow-sm md:hidden">
            {monthDays.length === 0 ? (
              <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('commissions.nothingThisMonth')}</p>
            ) : (
              monthDays.map((date) => {
                const key = dayKey(date);
                return (
                  <div key={key} className={`flex flex-col gap-1.5 ${listDayLook(key, today).items}`}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={`text-sm font-semibold capitalize ${listDayLook(key, today).heading}`}>
                        {date.toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' })}
                      </h3>
                      <Link
                        to={newOn(key)}
                        aria-label={t('commissions.newOnDay', { date: date.toLocaleDateString(i18n.language, { day: 'numeric', month: 'long' }) })}
                        className="flex size-7 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition hover:bg-neutral-100 admin-dark:border-neutral-700 admin-dark:text-neutral-400 admin-dark:hover:bg-white/10"
                      >
                        <Plus className="size-3.5" />
                      </Link>
                    </div>
                    {renderRuns(runsOf(byDay[key]), key, false)}
                  </div>
                );
              })
            )}
          </section>
        </>
      )}
    </div>
  );
}
