import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import SocialPostDialog from '../components/social-post-dialog.jsx';
import { PostChip, SocialLegend } from '../components/social-parts.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { PLATFORMS } from '../social.js';

// A cell's padding and day number, and each line in it (post or "+2 more")
// with the gap above it, in pixels; a day before "+2 more" when the weeks'
// height isn't known
const CELL_TOP = 12 + 24;
const LINE = 20 + 4;
const MAX_PER_DAY = 3;
const linesIn = (height) => (height ? Math.max(1, Math.floor((height - CELL_TOP) / LINE)) : MAX_PER_DAY);

// The height of the element the returned ref is on, kept up to date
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

const buttonClass =
  'flex size-8.5 cursor-pointer items-center justify-center rounded-full border border-neutral-200 admin-dark:border-neutral-700 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10';
const selectClass =
  'h-8.5 cursor-pointer rounded-full border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-1.5 text-sm outline-none transition focus:border-gold-300';
const optionClass = 'bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white';

/**
 * Sociale media > Kalender: the posts of a month on their days, in their
 * type's colour and their status's fill. A click on a day plans a post on
 * it; a click on a post opens it. On a phone, a list of the days that have
 * something.
 */
export default function SocialCalendarPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const [searchParams, setSearchParams] = useSearchParams();
  const month = monthFrom(searchParams.get('maand'));
  const weeks = weeksOf(month);
  const from = dayKey(weeks[0][0]);
  const to = dayKey(weeks.at(-1)[6]);
  const [platform, setPlatform] = useState('');
  const [weekRef, weekHeight] = useHeight();
  const lines = linesIn(weekHeight);
  const { data, error, isLoading } = useSWR(`social-posts?from=${from}&to=${to}${platform ? `&platform=${platform}` : ''}`, api.getPage, { keepPreviousData: true });
  // { post } to edit one, { day } for a new one on that day
  const [dialog, setDialog] = useState(null);

  const go = (months) => {
    const next = new Date(month.getFullYear(), month.getMonth() + months, 1);
    setSearchParams({ maand: `${next.getFullYear()}-${pad(next.getMonth() + 1)}` });
  };
  const today = dayKey(new Date());
  const byDay = {};
  for (const post of data?.items ?? []) (byDay[post.plannedAt.slice(0, 10)] ??= []).push(post);
  const open = (post) => setDialog({ post });
  const inMonth = (date) => date.getMonth() === month.getMonth();
  const monthDays = weeks.flat().filter((date) => inMonth(date) && byDay[dayKey(date)]);
  const weekdays = weeks[0].map((date) => date.toLocaleDateString(i18n.language, { weekday: 'short' }));
  const dayLabel = (date) => t('social.newOnDay', { date: date.toLocaleDateString(i18n.language, { day: 'numeric', month: 'long' }) });

  return (
    <div className="flex flex-col gap-4 p-6 lg:h-full">
      <section className="flex shrink-0 flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t('social.calendar')}</h1>
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('social.calendarSubtitle')}</p>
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
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} aria-label={t('social.allPlatforms')} className={selectClass}>
              <option value="" className={optionClass}>{t('social.allPlatforms')}</option>
              {PLATFORMS.map((value) => (
                <option key={value} value={value} className={optionClass}>{t(`social.platforms.${value}`)}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setDialog({ day: today })}
              className="flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400"
            >
              <Plus className="size-4" />
              {t('social.add')}
            </button>
          </div>
        </div>
        <SocialLegend />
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
                  const posts = byDay[key] ?? [];
                  const shown = posts.length > lines ? lines - 1 : lines;
                  const hidden = posts.slice(shown);
                  return (
                    <div
                      key={key}
                      // A click on the day itself (not on one of its posts) plans a post on it
                      onClick={(e) => {
                        if (!e.target.closest('button')) setDialog({ day: key });
                      }}
                      className={`group flex min-w-0 cursor-pointer flex-col gap-1 overflow-hidden border-r border-neutral-100 p-1.5 transition-colors last:border-r-0 hover:bg-gold-300/5 admin-dark:border-neutral-700/60 ${inMonth(date) ? '' : 'bg-neutral-50 admin-dark:bg-black/10'}`}
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setDialog({ day: key })}
                          aria-label={dayLabel(date)}
                          title={dayLabel(date)}
                          className="flex size-6 cursor-pointer items-center justify-center rounded-full text-neutral-500 opacity-0 transition group-hover:opacity-100 hover:bg-neutral-100 focus-visible:opacity-100 admin-dark:text-neutral-400 admin-dark:hover:bg-white/10"
                        >
                          <Plus className="size-3.5" />
                        </button>
                        <span
                          className={`flex size-6 items-center justify-center rounded-full text-xs tabular-nums ${
                            key === today ? 'bg-gold-gradient font-bold text-(color:--admin-on-accent)' : inMonth(date) ? 'text-neutral-700 admin-dark:text-neutral-200' : 'text-neutral-400 admin-dark:text-neutral-500'
                          }`}
                        >
                          {date.getDate()}
                        </span>
                      </div>
                      {posts.slice(0, shown).map((post) => (
                        <PostChip key={post.id} post={post} onOpen={open} compact />
                      ))}
                      {hidden.length > 0 && (
                        <p className="px-1.5 text-xs text-neutral-500 admin-dark:text-neutral-400" title={hidden.map((post) => post.title).join('\n')}>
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
              <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('social.nothingThisMonth')}</p>
            ) : (
              monthDays.map((date) => {
                const key = dayKey(date);
                return (
                  <div key={key} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={`text-sm font-semibold capitalize ${key === today ? 'text-gold-300' : ''}`}>
                        {date.toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' })}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setDialog({ day: key })}
                        aria-label={dayLabel(date)}
                        className="flex size-7 cursor-pointer items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition hover:bg-neutral-100 admin-dark:border-neutral-700 admin-dark:text-neutral-400 admin-dark:hover:bg-white/10"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    {byDay[key].map((post) => (
                      <PostChip key={post.id} post={post} onOpen={open} />
                    ))}
                  </div>
                );
              })
            )}
          </section>
        </>
      )}

      {dialog && <SocialPostDialog post={dialog.post} day={dialog.day} onClose={() => setDialog(null)} />}
    </div>
  );
}
