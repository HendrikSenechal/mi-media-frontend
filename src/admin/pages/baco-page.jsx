import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Flame, GlassWater, Minus, Trash2, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { formatMoney } from '../commissions.js';
import ErrorMessage from '../components/error-message.jsx';
import Figure from '../components/figure.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';

// What flies out of the glass on a click, picked at random
const POPS = ['🥃', '🍋', '✨', '🎉', '🥂', '🧊'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
// A click's three: the glass, and two others, never the same twice
function clickEmoji() {
  const others = POPS.slice(1);
  const first = pick(others);
  return [POPS[0], first, pick(others.filter((emoji) => emoji !== first))];
}

// How hard the emoji's pulled down, in px/s²
const GRAVITY = 2200;

/**
 * An emoji shot out of the glass at `x`, `y` (on screen) in a random
 * direction, mostly upwards, that then falls off the bottom of the screen.
 */
function Flyer({ flyer, onDone }) {
  const ref = useRef(null);
  // Before it's painted, so it never shows still on the glass
  useLayoutEffect(() => {
    const { y, angle, speed, spin } = flyer;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    // Until it's below the screen: y + vy·t + g·t²/2 = bottom
    const drop = window.innerHeight + 80 - y;
    const seconds = (-vy + Math.sqrt(vy * vy + 2 * GRAVITY * drop)) / GRAVITY;
    const frames = Array.from({ length: 31 }, (_, i) => {
      const t = (seconds * i) / 30;
      return { transform: `translate(${vx * t}px, ${vy * t + (GRAVITY * t * t) / 2}px) rotate(${spin * t}deg)` };
    });
    // Kept below the screen once done, until it's taken away
    const animation = ref.current.animate(frames, { duration: seconds * 1000, easing: 'linear', fill: 'forwards' });
    animation.onfinish = () => onDone(flyer.id);
    return () => animation.cancel();
  }, [flyer, onDone]);

  return (
    // Centred on its start; the inner one flies
    <span className="absolute -translate-1/2 text-4xl" style={{ left: flyer.x, top: flyer.y }}>
      <span ref={ref} className="block">{flyer.emoji}</span>
    </span>
  );
}

// The stored times are UTC ("2026-11-02 21:14:03")
const toDate = (value) => new Date(`${value.replace(' ', 'T')}Z`);

// The chart's top line and its four steps: whole numbers, round enough
function scaleFor(most) {
  if (most <= 0) return { top: 4, step: 1 };
  const rough = most / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough && Number.isInteger(n)) ?? 10 * power;
  return { top: step * 4, step };
}

// The average of a list of counts, to one decimal
const averageOf = (counts) => Math.round((counts.reduce((sum, n) => sum + n, 0) / counts.length) * 10) / 10;

// The days in whole weeks, the last ending today (a few days left over at the
// start are left out): where each starts and ends in `daily`, and its average
function weeksOf(daily) {
  const weeks = [];
  for (let end = daily.length; end >= 7; end -= 7) {
    weeks.unshift({ start: end - 7, end: end - 1, average: averageOf(daily.slice(end - 7, end)) });
  }
  // The moving average over the last MOVING weeks, once there are that many
  weeks.forEach((week, i) => {
    week.moving = i < MOVING - 1 ? null : averageOf(weeks.slice(i - MOVING + 1, i + 1).map((w) => w.average));
  });
  return weeks;
}
// The moving average's weeks
const MOVING = 4;

// Rising green, falling red, as on the chart
const RISES = {
  up: { Arrow: ArrowUpRight, Icon: TrendingUp, text: 'text-green-600 admin-dark:text-green-400', tone: 'bg-green-500/10 text-green-600 admin-dark:text-green-400' },
  down: { Arrow: ArrowDownRight, Icon: TrendingDown, text: 'text-[#d4475e]', tone: 'bg-[#d4475e]/10 text-[#d4475e]' },
  flat: { Arrow: ArrowRight, Icon: Minus, text: 'text-neutral-500 admin-dark:text-neutral-400', tone: undefined },
};

// The weeks the past 7 days are held against, as an average week
const PAST_WEEKS = 4;

/**
 * The past 7 days against an average week of the PAST_WEEKS before: up or
 * down, by how much. `format` writes a value; no price: `null`, a dash.
 */
function TrendFigure({ label, now, before, format }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const rise = RISES[now > before ? 'up' : now < before ? 'down' : 'flat'];
  const change = before === 0
    ? null
    : ((now - before) / before).toLocaleString(i18n.language, { style: 'percent', maximumFractionDigits: 0, signDisplay: 'exceptZero' });
  if (!format) return <Figure compact label={label} value="—" Icon={Minus} />;
  return (
    <Figure
      compact
      label={label}
      value={
        <span className="flex flex-wrap items-center gap-x-2">
          {format(now)}
          {/* Up or down, next to it; against what: on hover */}
          {change !== null && (
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ${rise.tone ?? 'bg-neutral-100 text-neutral-500 admin-dark:bg-white/10 admin-dark:text-neutral-400'}`}
              title={t('baco.trend.before', { value: format(before), count: PAST_WEEKS })}
            >
              <rise.Arrow className="size-3.5" />
              {change}
            </span>
          )}
        </span>
      }
      Icon={rise.Icon}
      tone={rise.tone}
    />
  );
}

/** The weekday with the most Baco's on average, over the past year. */
function BusiestDay({ from, daily }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const [fromYear, fromMonth, fromDay] = from.split('-').map(Number);
  const days = daily.map((count, i) => ({ count, date: new Date(fromYear, fromMonth - 1, fromDay + i) }));
  const perWeekday = [0, 1, 2, 3, 4, 5, 6].map((weekday) => {
    const counts = days.filter(({ date }) => date.getDay() === weekday).map(({ count }) => count);
    return { weekday, date: days.find(({ date }) => date.getDay() === weekday).date, average: averageOf(counts) };
  });
  const busiest = perWeekday.reduce((most, day) => (day.average > most.average ? day : most));
  return (
    <Figure
      compact
      label={t('baco.trend.busiest')}
      value={<span className="capitalize">{busiest.date.toLocaleDateString(i18n.language, { weekday: 'long' })}</span>}
      Icon={Flame}
    />
  );
}

// Each stretch of the line: green going up, red going down, grey when flat
const TRENDS = [
  { key: 'up', className: 'stroke-green-500', test: (a, b) => b > a },
  { key: 'down', className: 'stroke-[#d4475e]', test: (a, b) => b < a },
  { key: 'flat', className: 'stroke-neutral-300 admin-dark:stroke-neutral-600', test: (a, b) => b === a },
];

/**
 * The past year's Baco's per day, averaged per week, as a line ending with
 * this week (`from` is the first day in `daily`, "2025-11-04"). Hovering shows
 * that week's average.
 */
function DailyBacos({ from, daily, price }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const [hover, setHover] = useState(null);
  const weeks = weeksOf(daily);
  const last = weeks.length - 1;
  const { top, step } = scaleFor(Math.max(...weeks.map((week) => week.average)));
  const [fromYear, fromMonth, fromDay] = from.split('-').map(Number);
  const dayOf = (i) => new Date(fromYear, fromMonth - 1, fromDay + i);
  // Across: the days, from the first week's last day (its point) to today's
  const firstDay = weeks[0].end;
  const days = weeks[last].end - firstDay;
  const x = (day) => day - firstDay;
  const y = (average) => top - average;
  // The weeks themselves, plain grey
  const weekLine = weeks.map((week, i) => `${i ? 'L' : 'M'}${x(week.end)} ${y(week.average)}`).join('');
  // Over it the moving average, green going up and red going down
  const paths = TRENDS.map((trend) => {
    let d = '';
    for (let i = MOVING - 1; i < last; i++) {
      const [a, b] = [weeks[i], weeks[i + 1]];
      if (trend.test(a.moving, b.moving)) d += `M${x(a.end)} ${y(a.moving)}L${x(b.end)} ${y(b.moving)}`;
    }
    return { ...trend, d };
  });
  // Where each month starts along the line (none too close to the end to fit)
  const months = daily
    .map((_, i) => ({ date: dayOf(i), at: x(i) / days }))
    .filter(({ date, at }) => date.getDate() === 1 && at >= 0 && at < 0.96);
  const shortDate = (date) => date.toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' });
  const longDate = (date) => date.toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' });
  const weekDates = (week) => `${shortDate(dayOf(week.start))} – ${longDate(dayOf(week.end))}`;
  const number = (n) => n.toLocaleString(i18n.language, { maximumFractionDigits: 1 });

  const onMove = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const index = Math.round(((e.clientX - box.left) / box.width) * last);
    setHover(Math.max(0, Math.min(last, index)));
  };
  const point = (i) => ({ left: `${(x(weeks[i].end) / days) * 100}%`, top: `${(y(weeks[i].average) / top) * 100}%` });

  return (
    <section className="flex min-h-0 flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div>
        <h2 className="text-lg font-bold">{t('baco.perDay')}</h2>
        <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{longDate(dayOf(weeks[0].start))} – {longDate(dayOf(weeks[last].end))}</p>
      </div>

      {/* Which line is which */}
      <div className="-mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-500 admin-dark:text-neutral-400">
        <span className="flex items-center gap-1.5">
          <span className="h-px w-4 bg-neutral-300 admin-dark:bg-neutral-600" />
          {t('baco.weekAverage')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="flex h-0.5 w-4 overflow-hidden rounded-full">
            <span className="flex-1 bg-green-500" />
            <span className="flex-1 bg-[#d4475e]" />
          </span>
          {t('baco.movingAverage', { count: MOVING })}
        </span>
      </div>

      {/* At most this high; lower when the screen is */}
      <div className="flex h-52 min-h-24 gap-3" aria-hidden="true">
        {/* The counts along the side, with faint lines across */}
        <div className="flex flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-neutral-400">
          {[4, 3, 2, 1, 0].map((line) => (
            <span key={line} className="-my-1.5 leading-3">{(step * line).toLocaleString(i18n.language)}</span>
          ))}
        </div>
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
            {[0, 1, 2, 3, 4].map((line) => (
              <span key={line} className="border-t border-neutral-200 admin-dark:border-white/10" />
            ))}
          </div>

          <div className="absolute inset-x-0 top-0 bottom-6" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
            <svg viewBox={`0 0 ${days} ${top}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
              <path d={weekLine} fill="none" strokeWidth="1" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-neutral-200 admin-dark:stroke-neutral-700" />
              {paths.map(({ key, className, d }) => (
                <path key={key} d={d} fill="none" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" className={key === 'flat' ? 'stroke-neutral-500 admin-dark:stroke-neutral-400' : className} />
              ))}
            </svg>

            {/* This week on the line */}
            <span className="pointer-events-none absolute size-2 -translate-1/2 rounded-full bg-gold-300 ring-2 ring-white admin-dark:ring-neutral-800" style={point(last)} />

            {/* The week under the pointer: a line down, its dot and its average */}
            {hover !== null && (
              <>
                <span className="pointer-events-none absolute inset-y-0 border-l border-dashed border-neutral-400 admin-dark:border-neutral-500" style={{ left: point(hover).left }} />
                <span className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full bg-neutral-900 ring-2 ring-white admin-dark:bg-white admin-dark:ring-neutral-800" style={point(hover)} />
                <div
                  className={`pointer-events-none absolute top-2 z-10 overflow-hidden rounded-item bg-white text-xs whitespace-nowrap shadow-lg ring-1 ring-black/5 admin-dark:bg-neutral-700 admin-dark:ring-white/10 ${
                    hover < last * 0.66 ? 'ml-3' : '-translate-x-full -ml-3'
                  }`}
                  style={{ left: point(hover).left }}
                >
                  <p className="bg-neutral-100 px-3 py-1.5 text-neutral-600 admin-dark:bg-white/5 admin-dark:text-neutral-300">
                    {weekDates(weeks[hover])}
                  </p>
                  <p className="px-3 py-2 font-semibold text-neutral-900 admin-dark:text-white">
                    🥃 {t('baco.perDayValue', { value: number(weeks[hover].average) })}
                    {price !== null && (
                      <span className="block font-normal text-neutral-500 admin-dark:text-neutral-400">
                        {t('baco.perDayValue', { value: formatMoney(weeks[hover].average * price, i18n.language) })}
                      </span>
                    )}
                    {weeks[hover].moving !== null && (
                      <span className="block font-normal text-neutral-500 admin-dark:text-neutral-400">
                        {t('baco.movingAverage', { count: MOVING })}: {number(weeks[hover].moving)}
                      </span>
                    )}
                  </p>
                </div>
              </>
            )}
          </div>

          {/* The months below, from where each starts */}
          {months.map(({ date, at }) => (
            <span key={at} className="absolute bottom-0 flex h-6 items-end text-[11px] text-neutral-500 admin-dark:text-neutral-400" style={{ left: `${at * 100}%` }}>
              {date.toLocaleDateString(i18n.language, { month: 'short' })}
            </span>
          ))}
        </div>
      </div>

      {/* The weeks as a table, for screen readers */}
      <table className="sr-only">
        <caption>{t('baco.perDay')}</caption>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.start}>
              <th scope="row">{weekDates(week)}</th>
              <td>{t('baco.perDayValue', { value: number(week.average) })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/**
 * The Baco counter: a cookie clicker with a cocktail. Every click is one
 * more Baco for Mirco, saved with its time and who clicked; everyone signed
 * in shares the same count. A day runs from the reset hour (settings) to the
 * next; the counter and the list show that day's.
 */
export default function BacoPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  // Others count too: look again now and then
  const { data, error, mutate } = useSWR('baco', api.getById, { refreshInterval: 15000 });
  const [clickError, setClickError] = useState(null);
  // Each click's "+1", floating up from the glass until its animation ends,
  // each its own way (sideways and turning)
  const [pops, setPops] = useState([]);
  // Each click's three emoji, shot out of the glass until they're off the screen
  const [flyers, setFlyers] = useState([]);
  const landed = useCallback((id) => setFlyers((list) => list.filter((f) => f.id !== id)), []);
  // Now and then an emoji above the glass: where, which and turned how
  const [peek, setPeek] = useState(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer;
    const next = () => {
      timer = setTimeout(() => {
        setPeek({ id: Date.now(), emoji: pick(POPS), left: `${25 + Math.random() * 50}%`, rot: `${Math.round(Math.random() * 40 - 20)}deg` });
        next();
      }, 2500 + Math.random() * 5500);
    };
    next();
    return () => clearTimeout(timer);
  }, []);
  // Raised on every click: restarts the glass's squish
  const [clicks, setClicks] = useState(0);

  if (error) return <div className="p-6"><ErrorMessage error={error} /></div>;
  if (!data) return <Loader />;

  const click = async (e) => {
    setClickError(null);
    const id = Date.now() + Math.random();
    const pop = { id, dx: `${Math.round(Math.random() * 160 - 80)}px`, rot: `${Math.round(Math.random() * 70 - 35)}deg` };
    setPops((list) => [...list, pop]);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const box = e.currentTarget.getBoundingClientRect();
      setFlyers((list) => [
        ...list,
        ...clickEmoji().map((emoji, i) => ({
          id: id + i / 10,
          emoji,
          x: box.left + box.width / 2,
          y: box.top + box.height / 2,
          // Mostly up, a little to either side: 245° to 295°
          angle: ((245 + Math.random() * 50) * Math.PI) / 180,
          speed: 450 + Math.random() * 350,
          spin: Math.random() * 1440 - 720,
        })),
      ]);
    }
    setClicks((n) => n + 1);
    try {
      // Counts at once, then takes the saved count and times from the backend
      await mutate(() => api.post('baco', { arg: {} }), {
        // One more in total, and in this month's bar
        optimisticData: (current) => ({
          ...current,
          total: current.total + 1,
          today: current.today + 1,
          yearCount: current.yearCount + 1,
          daily: current.daily.map((count, i) => (i === current.daily.length - 1 ? count + 1 : count)),
        }),
        rollbackOnError: true,
        revalidate: false,
      });
    } catch (err) {
      setClickError(err);
    }
  };

  // Takes one of today's back, whoever counted it: gone at once, then the
  // saved counts from the backend
  const remove = async (item) => {
    setClickError(null);
    try {
      await mutate(async () => (await api.axios.delete(`baco/${item.id}`)).data, {
        optimisticData: (current) => ({
          ...current,
          total: current.total - 1,
          today: current.today - 1,
          yearCount: current.yearCount - 1,
          daily: current.daily.map((count, i) => (i === current.daily.length - 1 ? count - 1 : count)),
          recent: current.recent.filter((other) => other.id !== item.id),
        }),
        rollbackOnError: true,
        revalidate: false,
      });
    } catch (err) {
      setClickError(err);
    }
  };

  const time = (value) =>
    toDate(value).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  // What that many Baco's cost at the set price; no price: a dash
  const money = (count) => (data.price === null ? '—' : formatMoney(count * data.price, i18n.language));
  // The past 7 days, and an average week of the weeks before
  const sum = (counts) => counts.reduce((total, n) => total + n, 0);
  const weekCount = sum(data.daily.slice(-7));
  const pastWeekCount = sum(data.daily.slice(-7 * (PAST_WEEKS + 1), -7)) / PAST_WEEKS;
  const since = toDate(data.todayFrom).toLocaleString(i18n.language, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    // On a desktop it all fits on the screen; the chart and the list give way
    <div className="flex flex-col gap-4 p-6 lg:h-full">
      <div className="grid shrink-0 gap-4 lg:grid-cols-[minmax(0,1fr)_14rem_14rem] xl:grid-cols-[minmax(0,1fr)_18rem_18rem]">
        {/* The glass on the page itself, no card behind it */}
        <section className="flex flex-col items-center justify-center gap-6 p-6 text-center lg:gap-4 lg:p-0">
          <h1 className="text-2xl font-bold sm:text-3xl">{t('baco.title')}</h1>

          <div className="relative flex size-56 items-center justify-center sm:size-64 lg:size-44">
            {/* A soft white glow, and a few things floating around (in front of the glass) */}
            <span aria-hidden="true" className="absolute -inset-10 rounded-full bg-radial from-white via-white/60 to-transparent to-70% blur-md admin-dark:from-white/15 admin-dark:via-white/5" />
            <span aria-hidden="true" className="baco-drift pointer-events-none absolute left-3 top-6 z-10 text-3xl">🍋</span>
            <span aria-hidden="true" className="baco-drift pointer-events-none absolute bottom-8 right-2 z-10 text-2xl [animation-delay:-1.2s]">🧊</span>
            <span aria-hidden="true" className="baco-drift pointer-events-none absolute right-8 top-2 z-10 text-xl [animation-delay:-2.1s]">✨</span>

            <button
              type="button"
              onClick={click}
              aria-label={t('baco.click')}
              title={t('baco.click')}
              className="group relative cursor-pointer rounded-full p-4 outline-none transition focus-visible:ring-4 focus-visible:ring-gold-200/50"
            >
              <span className="baco-bob block">
                <span
                  key={clicks}
                  className={`block select-none text-[7rem] leading-none drop-shadow-[0_10px_12px_rgb(0_0_0/0.18)] transition-transform duration-200 group-hover:-rotate-12 group-hover:scale-110 sm:text-[8.5rem] lg:text-[6.5rem] ${clicks ? 'baco-squish' : ''}`}
                >
                  🥃
                </span>
              </span>
            </button>

            {peek && (
              <span
                key={peek.id}
                aria-hidden="true"
                style={{ left: peek.left, '--rot': peek.rot }}
                onAnimationEnd={() => setPeek(null)}
                className="baco-peek pointer-events-none absolute -top-6 z-10 text-3xl"
              >
                {peek.emoji}
              </span>
            )}

            {pops.map((pop) => (
              <span
                key={pop.id}
                aria-hidden="true"
                style={{ '--dx': pop.dx, '--rot': pop.rot }}
                onAnimationEnd={() => setPops((list) => list.filter((p) => p !== pop))}
                className="baco-plus pointer-events-none absolute left-1/2 top-8 z-60 rounded-full bg-(--admin-complement) px-3.5 py-1 text-3xl font-black text-(color:--admin-on-complement) shadow-lg ring-4 ring-white/80 admin-dark:ring-neutral-900/80"
              >
                +1
              </span>
            ))}
          </div>

          {/* The emoji fly over the whole screen */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
            {flyers.map((flyer) => (
              <Flyer key={flyer.id} flyer={flyer} onDone={landed} />
            ))}
          </div>

          <div>
            <p className="text-6xl font-bold tabular-nums" aria-live="polite">{data.today.toLocaleString(i18n.language)}</p>
            <p className="mt-1 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('baco.today', { count: data.today })}</p>
          </div>

          <ErrorMessage error={clickError} />
        </section>

        {/* Next to it on a wide screen, as high as it (so the space below them
          is the same as between them); below it otherwise */}
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 lg:grid-rows-3">
          <Figure compact label={t('baco.stats.todaySpent')} value={money(data.today)} Icon={Wallet} />
          <Figure compact label={t('baco.stats.yearCount')} value={data.yearCount.toLocaleString(i18n.language)} Icon={CalendarDays} />
          <Figure compact label={t('baco.stats.yearSpent')} value={money(data.yearCount)} Icon={GlassWater} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 lg:grid-rows-3">
          <TrendFigure
            label={t('baco.trend.spent')}
            now={weekCount}
            before={pastWeekCount}
            format={data.price === null ? null : (count) => formatMoney(count * data.price, i18n.language)}
          />
          <TrendFigure label={t('baco.trend.count')} now={weekCount} before={pastWeekCount} format={(count) => t('baco.count', { count: Math.round(count) })} />
          <BusiestDay from={data.dailyFrom} daily={data.daily} />
        </div>
      </div>

      <div className="grid items-start gap-4 lg:min-h-0 lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)] lg:items-stretch">
        <DailyBacos from={data.dailyFrom} daily={data.daily} price={data.price} />

        {/* No higher than the chart next to it; the rows scroll */}
        <section className="flex max-h-80 min-h-0 flex-col rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
          <h2 className="text-lg font-bold">{t('baco.recent')}</h2>
          <p className="mb-3 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('baco.since', { time: since })}</p>
          {data.recent.length === 0 ? (
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('baco.none')}</p>
          ) : (
            <ol className="min-h-0 flex-1 divide-y divide-neutral-100 overflow-y-auto admin-dark:divide-neutral-700">
              {data.recent.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-1.5 text-sm">
                  <GlassWater className="size-4 shrink-0 text-gold-200" />
                  <time dateTime={toDate(item.clickedAt).toISOString()} className="tabular-nums">{time(item.clickedAt)}</time>
                  <span className="ml-auto truncate text-neutral-500 admin-dark:text-neutral-400">{item.clickedBy ?? t('baco.unknown')}</span>
                  <button
                    type="button"
                    onClick={() => remove(item)}
                    aria-label={t('baco.remove', { time: time(item.clickedAt) })}
                    title={t('baco.remove', { time: time(item.clickedAt) })}
                    className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-400 transition hover:bg-[#d4475e]/15 hover:text-[#d4475e]"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
