import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { ASSIGNMENT_TYPE_ICONS, CATEGORIES, categoryClasses, formatTime } from '../commissions.js';

// A day in a cell before "+2 more", when the weeks' height isn't known
const MAX_PER_DAY = 3;
// A cell's padding and day number, and each line in it (item or "+2 more")
// with the gap above it, in pixels
const CELL_TOP = 12 + 24;
const LINE = 20 + 4;

// How many lines fit in a week `height` pixels high
const linesIn = (height) => (height ? Math.max(1, Math.floor((height - CELL_TOP) / LINE)) : MAX_PER_DAY);

// The height of the element the returned ref is on (once it's there), kept
// up to date
function useHeight() {
  const [element, setElement] = useState(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, height];
}

const pad = (n) => String(n).padStart(2, '0');
// "2027-06-12" for a local date
const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

// The month from ?maand=2027-06, else this one
function monthFrom(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(value ?? '');
  const now = new Date();
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, 1) : new Date(now.getFullYear(), now.getMonth(), 1);
}

// The weeks shown: from the Monday before the 1st to the Sunday after the last day
function weeksOf(month) {
  const first = addDays(month, -((month.getDay() + 6) % 7));
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const end = addDays(last, 6 - ((last.getDay() + 6) % 7));
  const weeks = [];
  for (let day = first; day <= end; day = addDays(day, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
  }
  return weeks;
}

// The days a period covers; one ending at midnight stops the day before
function daysOf(item) {
  const start = new Date(`${item.startAt.slice(0, 10)}T00:00`);
  const endAt = new Date(item.endAt);
  const end = item.endAt.slice(11) === '00:00' ? addDays(endAt, -1) : endAt;
  const days = [];
  for (let day = start; dayKey(day) <= dayKey(end); day = addDays(day, 1)) days.push(dayKey(day));
  return days.length ? days : [dayKey(start)];
}

/** One assignment on one day: its time, commission and colour, to the commission. */
function CalendarItem({ item, day, compact = false }) {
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
    item.employee,
    t(`commissions.statuses.${item.status}`),
  ].filter(Boolean).join('\n');

  return (
    <Link
      to={adminPath(`/commissies/${item.commissionId}`)}
      title={details}
      className={`flex min-w-0 items-center gap-1.5 rounded-md px-1.5 transition-colors ${categoryClasses(item.category).item} ${off ? 'line-through opacity-50' : ''} ${compact ? 'py-0.5 text-xs' : 'py-1.5 text-sm'}`}
    >
      {Icon && <Icon className="size-3 shrink-0 opacity-70" />}
      <span className="shrink-0 tabular-nums opacity-75">{time}</span>
      <span className="truncate font-medium">{item.commissionTitle}</span>
    </Link>
  );
}

/**
 * Commissies > Kalender: every assignment's days in a month, coloured by the
 * kind of commission (corporate, event, wedding...). On a phone, a list of
 * the days that have something.
 */
export default function CommissionCalendarPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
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

  // Each day's items, by start
  const byDay = {};
  for (const item of data?.items ?? []) {
    for (const day of daysOf(item)) (byDay[day] ??= []).push(item);
  }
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
              to={`${adminPath('/account')}#agenda`}
              className="flex items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
            >
              <CalendarPlus className="size-4" />
              {t('calendarFeeds.link')}
            </Link>
          </div>
        </div>

        {/* Which colour is which kind */}
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {CATEGORIES.map((category) => (
            <li key={category} className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-full ${categoryClasses(category).dot}`} />
              {t(`commissions.categories.${category}`)}
            </li>
          ))}
        </ul>
      </section>

      <ErrorMessage error={error} />

      {isLoading && !data ? (
        <Loader />
      ) : (
        <>
          {/* The month, from md up */}
          <section className="hidden overflow-hidden rounded-card bg-white admin-dark:bg-neutral-800 shadow-sm md:flex md:flex-col lg:min-h-0 lg:flex-1">
            <div className="grid grid-cols-7 border-b border-neutral-200 admin-dark:border-neutral-700">
              {weekdays.map((name) => (
                <p key={name} className="px-2 py-2 text-center text-xs font-semibold uppercase tracking-wider text-neutral-500 admin-dark:text-neutral-400">{name}</p>
              ))}
            </div>
            {weeks.map((week, i) => (
              <div key={dayKey(week[0])} ref={i === 0 ? weekRef : undefined} className="grid min-h-28 grid-cols-7 border-b lg:min-h-0 lg:flex-1 border-neutral-100 last:border-b-0 admin-dark:border-neutral-700/60">
                {week.map((date) => {
                  const key = dayKey(date);
                  const items = byDay[key] ?? [];
                  // All, or one line less to say how many more
                  const shown = items.length > lines ? lines - 1 : lines;
                  const hidden = items.slice(shown);
                  return (
                    <div key={key} className={`flex min-w-0 flex-col gap-1 overflow-hidden border-r border-neutral-100 p-1.5 last:border-r-0 admin-dark:border-neutral-700/60 ${inMonth(date) ? '' : 'bg-neutral-50 admin-dark:bg-black/10'}`}>
                      <span
                        className={`flex size-6 items-center justify-center self-end rounded-full text-xs tabular-nums ${
                          key === today ? 'bg-gold-gradient font-bold text-(color:--admin-on-accent)' : inMonth(date) ? 'text-neutral-700 admin-dark:text-neutral-200' : 'text-neutral-400 admin-dark:text-neutral-500'
                        }`}
                      >
                        {date.getDate()}
                      </span>
                      {items.slice(0, shown).map((item) => <CalendarItem key={item.id} item={item} day={key} compact />)}
                      {hidden.length > 0 && (
                        <p className="px-1.5 text-xs text-neutral-500 admin-dark:text-neutral-400" title={hidden.map((item) => item.commissionTitle).join('\n')}>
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
                    <h3 className={`text-sm font-semibold capitalize ${key === today ? 'text-gold-300' : ''}`}>
                      {date.toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' })}
                    </h3>
                    {byDay[key].map((item) => <CalendarItem key={item.id} item={item} day={key} />)}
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
