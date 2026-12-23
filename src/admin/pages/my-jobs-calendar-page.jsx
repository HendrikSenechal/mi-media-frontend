import { Link, useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import { CalendarPlus, ChevronLeft, ChevronRight, Package } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { ASSIGNMENT_TYPE_ICONS, CATEGORIES, CATEGORY_COLOURS, formatDate, formatTime } from '../commissions.js';
import { dayKey, dayLook, daysOf, linesIn, listDayLook, monthFrom, pad, useHeight, weeksOf } from '../calendar.js';
import HoverCard from '../components/hover-card.jsx';

// How a job looks: its kind of shoot is its colour; confirmed by you it's
// filled, still asked of you it's striped; cancelled grey and struck
// through. A delivery deadline is outlined in the colour
// Cancelled itself, or its commission cancelled or declined
const isOff = (job) => job.status === 'cancelled' || job.commission.status === 'cancelled' || job.commission.status === 'declined';
const lookOf = (job) => (isOff(job) ? 'cancelled' : job.response === 'pending' ? 'waiting' : 'planned');

/** The style of a job's item: its kind's colour, filled, striped or outlined. Grey without a kind (the legend). */
function jobLook(category, look) {
  const colour = CATEGORY_COLOURS[category] ?? '#8a8a8a';
  if (look === 'planned') return { style: { backgroundColor: colour }, className: 'text-white hover:brightness-95' };
  if (look === 'waiting') {
    return {
      style: { backgroundImage: `repeating-linear-gradient(-45deg, ${colour}66 0 5px, ${colour}1f 5px 10px)` },
      className: 'text-neutral-900 hover:brightness-95 admin-dark:text-white admin-dark:hover:brightness-110',
    };
  }
  if (look === 'delivery') return { style: { border: `1px solid ${colour}` }, className: 'text-neutral-700 hover:bg-neutral-100 admin-dark:text-neutral-200 admin-dark:hover:bg-white/5' };
  return { style: {}, className: 'bg-neutral-100 text-neutral-500 line-through hover:bg-neutral-200 admin-dark:bg-white/5 admin-dark:text-neutral-400' };
}

/** A small example of a look, for the legend. */
const Swatch = ({ category = null, look }) => {
  const { style, className } = jobLook(category, look);
  return <span style={style} className={`h-3.5 w-6 rounded ${className}`} aria-hidden="true" />;
};

/** A job on one of its days (or its delivery deadline): to the job. */
function JobItem({ entry, day, compact = false }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { job, period, kind } = entry;
  const look = jobLook(job.commission.category, kind === 'delivery' ? 'delivery' : lookOf(job));
  const Icon = kind === 'delivery' ? Package : ASSIGNMENT_TYPE_ICONS[job.type];
  let time = t('myJobs.deliver');
  if (period) {
    const days = daysOf(period);
    time = period.startAt.slice(0, 10) === day ? formatTime(period.startAt, i18n.language) : days.at(-1) === day ? `– ${formatTime(period.endAt, i18n.language)}` : t('commissions.allDay');
  }
  const details = [
    `${job.title} · ${job.commission.title}`,
    period ? `${formatTime(period.startAt, i18n.language)} – ${formatTime(period.endAt, i18n.language)}` : t('commissions.deliverBy', { date: formatDate(job.deliveryDue, i18n.language) }),
    [job.location?.name, job.location?.city].filter(Boolean).join(', '),
    t(`commissions.categories.${job.commission.category}`),
    kind === 'delivery' ? null : t(`myJobs.looks.${lookOf(job)}`),
  ];

  return (
    <HoverCard lines={details}>
      <Link
        to={adminPath(`/opdrachten/${job.id}`)}
        style={look.style}
        className={`flex min-w-0 items-center gap-1.5 rounded-md px-1.5 transition ${look.className} ${compact ? 'py-0.5 text-xs' : 'py-1.5 text-sm'}`}
      >
        {Icon && <Icon className="size-3 shrink-0 opacity-70" />}
        <span className="shrink-0 tabular-nums opacity-75">{time}</span>
        <span className="truncate font-medium">{job.commission.title}</span>
      </Link>
    </HoverCard>
  );
}

/**
 * Mijn opdrachten > Kalender: your jobs on their days in a month, those
 * waiting for your answer outlined, with their delivery deadlines. A click
 * opens the job. On a phone, a list of the days that have something.
 */
export default function MyJobsCalendarPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const [searchParams, setSearchParams] = useSearchParams();
  const month = monthFrom(searchParams.get('maand'));
  const weeks = weeksOf(month);
  const [weekRef, weekHeight] = useHeight();
  const lines = linesIn(weekHeight);
  const { data: jobs, error, isLoading } = useSWR('my-assignments', api.getAll);

  const go = (months) => {
    const next = new Date(month.getFullYear(), month.getMonth() + months, 1);
    setSearchParams({ maand: `${next.getFullYear()}-${pad(next.getMonth() + 1)}` });
  };
  const today = dayKey(new Date());

  // Each day's jobs by start, then the deadlines
  const byDay = {};
  const periods = (jobs ?? []).flatMap((job) => job.periods.map((period) => ({ kind: 'job', job, period })));
  periods.sort((a, b) => a.period.startAt.localeCompare(b.period.startAt));
  for (const entry of periods) {
    for (const day of daysOf(entry.period)) (byDay[day] ??= []).push(entry);
  }
  for (const job of jobs ?? []) {
    if (job.deliveryDue && job.status !== 'delivered' && job.status !== 'cancelled') {
      (byDay[job.deliveryDue] ??= []).push({ kind: 'delivery', job, period: null });
    }
  }
  const keyOf = (entry) => `${entry.kind}-${entry.job.id}-${entry.period?.id ?? ''}`;
  const inMonth = (date) => date.getMonth() === month.getMonth();
  const monthDays = weeks.flat().filter((date) => inMonth(date) && byDay[dayKey(date)]);
  const monthEntries = weeks.flat().flatMap((date) => byDay[dayKey(date)] ?? []);
  const shownLooks = new Set(monthEntries.map((entry) => (entry.kind === 'delivery' ? 'delivery' : lookOf(entry.job))));
  const shownCategories = CATEGORIES.filter((category) => monthEntries.some((entry) => entry.job.commission.category === category));
  const weekdays = weeks[0].map((date) => date.toLocaleDateString(i18n.language, { weekday: 'short' }));

  const buttonClass =
    'flex size-8.5 cursor-pointer items-center justify-center rounded-full border border-neutral-200 admin-dark:border-neutral-700 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10';

  return (
    <div className="flex flex-col gap-4 p-6 lg:h-full">
      <section className="flex min-h-18 shrink-0 flex-col justify-center gap-3 rounded-card bg-white admin-dark:bg-neutral-800 px-6 py-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t('myJobs.calendarTitle')}</h1>
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('myJobs.calendarSubtitle')}</p>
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

        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label={t('commissions.calendarLegend')}>
          {/* The kinds of shoot: their colour */}
          {shownCategories.map((category) => (
            <li key={category} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: CATEGORY_COLOURS[category] }} />
              {t(`commissions.categories.${category}`)}
            </li>
          ))}
          {/* How far along: the fill, in grey */}
          {['planned', 'waiting', 'cancelled', 'delivery']
            .filter((look) => shownLooks.has(look))
            .map((look) => (
              <li key={look} className="flex items-center gap-1.5">
                <Swatch look={look} />
                {t(`myJobs.looks.${look}`)}
              </li>
            ))}
          {!shownLooks.size && <li className="text-neutral-500 admin-dark:text-neutral-400">{t('myJobs.nothingThisMonth')}</li>}
        </ul>
      </section>

      <ErrorMessage error={error} />

      {isLoading && !jobs ? (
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
                  const shown = items.length > lines ? lines - 1 : lines;
                  const hidden = items.slice(shown);
                  return (
                    <div key={key} className={`flex min-w-0 flex-col gap-1 overflow-hidden border-r border-neutral-100 p-1.5 last:border-r-0 admin-dark:border-neutral-700/60 ${dayLook(key, today, inMonth(date)).cell}`}>
                      <div className="flex justify-end">
                        <span
                          className={`flex size-6 items-center justify-center rounded-full text-xs tabular-nums ${
                            dayLook(key, today, inMonth(date)).number
                          }`}
                        >
                          {date.getDate()}
                        </span>
                      </div>
                      {items.slice(0, shown).map((entry) => (
                        <JobItem key={keyOf(entry)} entry={entry} day={key} compact />
                      ))}
                      {hidden.length > 0 && (
                        <p className="px-1.5 text-xs text-neutral-500 admin-dark:text-neutral-400" title={hidden.map((entry) => entry.job.commission.title).join('\n')}>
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
              <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('myJobs.nothingThisMonth')}</p>
            ) : (
              monthDays.map((date) => {
                const key = dayKey(date);
                return (
                  <div key={key} className={`flex flex-col gap-1.5 ${listDayLook(key, today).items}`}>
                    <h3 className={`text-sm font-semibold capitalize ${listDayLook(key, today).heading}`}>
                      {date.toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' })}
                    </h3>
                    {byDay[key].map((entry) => (
                      <JobItem key={keyOf(entry)} entry={entry} day={key} />
                    ))}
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
