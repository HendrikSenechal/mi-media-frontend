import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import { CalendarPlus, ChevronLeft, ChevronRight, Inbox, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { ASSIGNMENT_TYPE_ICONS, formatTime } from '../commissions.js';
import { dayKey, daysOf, linesIn, monthFrom, pad, useHeight, weeksOf } from '../calendar.js';

// Each photographer their colour: the item, and its dot in the legend. In
// the order of the team list, so everyone keeps theirs from month to month;
// neighbours in the list get colours far apart.
const PHOTOGRAPHER_COLOURS = [
  { item: 'bg-sky-100 text-sky-900 hover:bg-sky-200 admin-dark:bg-sky-500/20 admin-dark:text-sky-100 admin-dark:hover:bg-sky-500/30', dot: 'bg-sky-500' },
  { item: 'bg-amber-100 text-amber-900 hover:bg-amber-200 admin-dark:bg-amber-500/20 admin-dark:text-amber-100 admin-dark:hover:bg-amber-500/30', dot: 'bg-amber-500' },
  { item: 'bg-violet-100 text-violet-900 hover:bg-violet-200 admin-dark:bg-violet-500/25 admin-dark:text-violet-100 admin-dark:hover:bg-violet-500/35', dot: 'bg-violet-500' },
  { item: 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200 admin-dark:bg-emerald-500/20 admin-dark:text-emerald-100 admin-dark:hover:bg-emerald-500/30', dot: 'bg-emerald-500' },
  { item: 'bg-rose-100 text-rose-900 hover:bg-rose-200 admin-dark:bg-rose-500/20 admin-dark:text-rose-100 admin-dark:hover:bg-rose-500/30', dot: 'bg-rose-500' },
  { item: 'bg-indigo-100 text-indigo-900 hover:bg-indigo-200 admin-dark:bg-indigo-500/25 admin-dark:text-indigo-100 admin-dark:hover:bg-indigo-500/35', dot: 'bg-indigo-500' },
  { item: 'bg-lime-100 text-lime-900 hover:bg-lime-200 admin-dark:bg-lime-500/20 admin-dark:text-lime-100 admin-dark:hover:bg-lime-500/30', dot: 'bg-lime-500' },
  { item: 'bg-pink-100 text-pink-900 hover:bg-pink-200 admin-dark:bg-pink-500/20 admin-dark:text-pink-100 admin-dark:hover:bg-pink-500/30', dot: 'bg-pink-500' },
  { item: 'bg-teal-100 text-teal-900 hover:bg-teal-200 admin-dark:bg-teal-500/20 admin-dark:text-teal-100 admin-dark:hover:bg-teal-500/30', dot: 'bg-teal-500' },
  { item: 'bg-orange-100 text-orange-900 hover:bg-orange-200 admin-dark:bg-orange-500/20 admin-dark:text-orange-100 admin-dark:hover:bg-orange-500/30', dot: 'bg-orange-500' },
];
// A job nobody is on yet: grey, outlined
const NOBODY = {
  item: 'border border-dashed border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 admin-dark:border-neutral-600 admin-dark:bg-transparent admin-dark:text-neutral-200 admin-dark:hover:bg-white/5',
  dot: 'border border-dashed border-neutral-400 bg-white admin-dark:bg-transparent',
};
// A request's wished-for day: outlined in the theme's colour, not a job yet
const REQUEST = {
  item: 'border border-dashed border-gold-300 bg-gold-300/5 text-neutral-800 hover:bg-gold-300/15 admin-dark:text-neutral-100',
  dot: 'border border-dashed border-gold-300 bg-gold-300/10',
};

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
  ].join('\n');

  return (
    <Link
      to={adminPath(`/aanvragen/${item.requestId}`)}
      title={details}
      className={`flex min-w-0 items-center gap-1.5 rounded-md px-1.5 transition-colors ${REQUEST.item} ${compact ? 'py-0.5 text-xs' : 'py-1.5 text-sm'}`}
    >
      <Inbox className="size-3 shrink-0 opacity-70" />
      <span className="shrink-0 tabular-nums opacity-75">{time}</span>
      <span className="truncate font-medium">{requestLabel(item)}</span>
    </Link>
  );
}

/** One assignment on one day: its time, commission and its photographer's colour, to the commission. */
function CalendarItem({ item, day, colour, compact = false }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const Icon = ASSIGNMENT_TYPE_ICONS[item.assignmentType];
  const starts = item.startAt.slice(0, 10) === day;
  const ends = daysOf(item).at(-1) === day;
  // The time on its first day; the days after it run on (or end)
  const time = starts ? formatTime(item.startAt, i18n.language) : ends ? `– ${formatTime(item.endAt, i18n.language)}` : t('commissions.allDay');
  const off = item.status === 'declined' || item.status === 'cancelled';
  const details = [
    `${item.commissionTitle} · ${item.clientName}`,
    `${item.assignmentTitle} (${t(`commissions.assignmentTypes.${item.assignmentType}`)})`,
    `${formatTime(item.startAt, i18n.language)} – ${formatTime(item.endAt, i18n.language)}`,
    item.employee ?? t('commissions.noEmployeeYet'),
    t(`commissions.categories.${item.category}`),
    t(`commissions.statuses.${item.status}`),
  ].filter(Boolean).join('\n');

  return (
    <Link
      to={adminPath(`/commissies/${item.commissionId}`)}
      title={details}
      className={`flex min-w-0 items-center gap-1.5 rounded-md px-1.5 transition-colors ${colour.item} ${off ? 'line-through opacity-50' : ''} ${compact ? 'py-0.5 text-xs' : 'py-1.5 text-sm'}`}
    >
      {Icon && <Icon className="size-3 shrink-0 opacity-70" />}
      <span className="shrink-0 tabular-nums opacity-75">{time}</span>
      <span className="truncate font-medium">{item.commissionTitle}</span>
    </Link>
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
  const weeks = weeksOf(month);
  const from = dayKey(weeks[0][0]);
  const to = dayKey(weeks.at(-1)[6]);
  // On a desktop the weeks share the screen's height; as many items per day as fit
  const [weekRef, weekHeight] = useHeight();
  const lines = linesIn(weekHeight);
  const { data, error, isLoading } = useSWR(`commissions/calendar?from=${from}&to=${to}`, api.getById, { keepPreviousData: true });

  const go = (months) => {
    const next = new Date(month.getFullYear(), month.getMonth() + months, 1);
    setSearchParams({ maand: `${next.getFullYear()}-${pad(next.getMonth() + 1)}` });
  };
  const today = dayKey(new Date());

  // Each photographer's colour, by their place in the team list (someone
  // no longer in it by their id)
  const colourOf = (employeeId) => {
    if (employeeId === null) return NOBODY;
    const place = team?.findIndex((member) => member.id === employeeId) ?? -1;
    return PHOTOGRAPHER_COLOURS[(place >= 0 ? place : employeeId) % PHOTOGRAPHER_COLOURS.length];
  };
  // Each day's jobs, by photographer (nobody yet last), then by start; then
  // the requests
  const jobs = [...(data?.items ?? [])].sort(
    (a, b) =>
      (a.employee === null) - (b.employee === null) ||
      (a.employee ?? '').localeCompare(b.employee ?? '', i18n.language) ||
      a.startAt.localeCompare(b.startAt),
  );
  const byDay = {};
  for (const item of jobs) {
    for (const day of daysOf(item)) (byDay[day] ??= []).push({ kind: 'job', item });
  }
  for (const item of data?.requests ?? []) {
    for (const day of daysOf(item)) (byDay[day] ??= []).push({ kind: 'request', item });
  }
  const render = ({ kind, item }, day, compact) =>
    kind === 'request' ? (
      <RequestItem key={`r${item.requestId}-${item.startAt}`} item={item} day={day} compact={compact} />
    ) : (
      <CalendarItem key={item.id} item={item} day={day} colour={colourOf(item.employeeId)} compact={compact} />
    );
  const nameOf = ({ kind, item }) => (kind === 'request' ? requestLabel(item) : item.commissionTitle);
  // The photographers this month, for the legend
  const photographers = [...new Map(jobs.filter((item) => item.employeeId !== null).map((item) => [item.employeeId, item.employee])).entries()];
  const hasNobody = jobs.some((item) => item.employeeId === null);
  const hasRequests = (data?.requests ?? []).length > 0;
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
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('commissions.calendarSubtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
              onClick={() => setSearchParams({})}
              className="ml-1 cursor-pointer rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
            >
              {t('commissions.thisMonth')}
            </button>
            <Link
              to={adminPath('/commissies/nieuw')}
              className="flex items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400"
            >
              <Plus className="size-4" />
              {t('commissions.add')}
            </Link>
            <Link
              to={`${adminPath('/account')}#agenda`}
              className="flex items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
            >
              <CalendarPlus className="size-4" />
              {t('calendarFeeds.link')}
            </Link>
          </div>
        </div>

        {/* Which colour is who: the photographers this month */}
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label={t('commissions.calendarLegend')}>
          {photographers.map(([id, name]) => (
            <li key={id} className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-full ${colourOf(id).dot}`} />
              {name}
            </li>
          ))}
          {hasNobody && (
            <li className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-full ${NOBODY.dot}`} />
              {t('commissions.noEmployeeYet')}
            </li>
          )}
          {hasRequests && (
            <li className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-full ${REQUEST.dot}`} />
              {t('commissions.calendarRequests')}
            </li>
          )}
          {!photographers.length && !hasNobody && !hasRequests && <li className="text-neutral-500 admin-dark:text-neutral-400">{t('commissions.nothingThisMonth')}</li>}
        </ul>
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
                  const items = byDay[key] ?? [];
                  // All, or one line less to say how many more
                  const shown = items.length > lines ? lines - 1 : lines;
                  const hidden = items.slice(shown);
                  return (
                    <div
                      key={key}
                      // A click on the day itself (not on one of its items) starts a commission on it
                      onClick={(e) => {
                        if (!e.target.closest('a')) navigate(newOn(key));
                      }}
                      className={`group flex min-w-0 cursor-pointer flex-col gap-1 overflow-hidden border-r border-neutral-100 p-1.5 transition-colors last:border-r-0 hover:bg-gold-300/5 admin-dark:border-neutral-700/60 ${inMonth(date) ? '' : 'bg-neutral-50 admin-dark:bg-black/10'}`}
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
                            key === today ? 'bg-gold-gradient font-bold text-(color:--admin-on-accent)' : inMonth(date) ? 'text-neutral-700 admin-dark:text-neutral-200' : 'text-neutral-400 admin-dark:text-neutral-500'
                          }`}
                        >
                          {date.getDate()}
                        </span>
                      </div>
                      {items.slice(0, shown).map((entry) => render(entry, key, true))}
                      {hidden.length > 0 && (
                        <p className="px-1.5 text-xs text-neutral-500 admin-dark:text-neutral-400" title={hidden.map(nameOf).join('\n')}>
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
                  <div key={key} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={`text-sm font-semibold capitalize ${key === today ? 'text-gold-300' : ''}`}>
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
                    {byDay[key].map((entry) => render(entry, key, false))}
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
