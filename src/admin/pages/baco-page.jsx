import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import { CalendarDays, GlassWater, Trash2, Wallet } from 'lucide-react';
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

/** This year's Baco's per month, from January to December. */
function MonthlyBacos({ year, monthly, price }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { top, step } = scaleFor(Math.max(...monthly));
  const monthName = (i, month) => new Date(2000, i, 1).toLocaleDateString(i18n.language, { month });
  const thisMonth = new Date().getFullYear() === year ? new Date().getMonth() : -1;

  return (
    <section className="flex flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div>
        <h2 className="text-lg font-bold">{t('baco.perMonth')}</h2>
        <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{year}</p>
      </div>

      <div className="flex gap-3" aria-hidden="true">
        {/* The counts along the side, with faint lines across */}
        <div className="flex h-52 flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-neutral-400">
          {[4, 3, 2, 1, 0].map((line) => (
            <span key={line} className="-my-1.5 leading-3">{(step * line).toLocaleString(i18n.language)}</span>
          ))}
        </div>
        <div className="relative grid h-52 flex-1 grid-cols-12">
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
            {[0, 1, 2, 3, 4].map((line) => (
              <span key={line} className="border-t border-neutral-200 admin-dark:border-white/10" />
            ))}
          </div>
          {monthly.map((count, i) => (
            <div key={i} className="group relative flex flex-col items-center">
              <div className="relative flex w-full flex-1 items-end justify-center px-[20%]">
                {/* This month's bar in the full colour, the others a little lighter */}
                <div
                  className={`w-full max-w-6 rounded-t-[3px] transition-[height] ${i === thisMonth ? 'bg-gold-300' : 'bg-gold-300/60 group-hover:bg-gold-300'}`}
                  style={{ height: `${(count / top) * 100}%` }}
                />
              </div>
              <span className={`flex h-6 items-end text-[11px] ${i === thisMonth ? 'font-semibold text-neutral-900 admin-dark:text-white' : 'text-neutral-500 admin-dark:text-neutral-400'}`}>
                {monthName(i, 'short')}
              </span>
              {/* The month's count on hover; the last months open to the left */}
              <div
                className={`pointer-events-none absolute top-4 z-10 overflow-hidden rounded-item bg-white text-xs whitespace-nowrap opacity-0 shadow-lg ring-1 ring-black/5 transition group-hover:opacity-100 admin-dark:bg-neutral-700 admin-dark:ring-white/10 ${
                  i < 8 ? 'left-1/2 ml-2' : 'right-1/2 mr-2'
                }`}
              >
                <p className="bg-neutral-100 px-3 py-1.5 text-neutral-600 admin-dark:bg-white/5 admin-dark:text-neutral-300">
                  {monthName(i, 'long')} {year}
                </p>
                <p className="px-3 py-2 font-semibold text-neutral-900 admin-dark:text-white">
                  🥃 {t('baco.count', { count })}
                  {price !== null && <span className="block font-normal text-neutral-500 admin-dark:text-neutral-400">{formatMoney(count * price, i18n.language)}</span>}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* The same counts as a table, for screen readers */}
      <table className="sr-only">
        <caption>{t('baco.perMonth')} {year}</caption>
        <tbody>
          {monthly.map((count, i) => (
            <tr key={i}>
              <th scope="row">{monthName(i, 'long')}</th>
              <td>{count}</td>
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
          monthly: current.monthly.map((count, i) => (i === new Date().getMonth() ? count + 1 : count)),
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
    const month = toDate(item.clickedAt).getMonth();
    try {
      await mutate(async () => (await api.axios.delete(`baco/${item.id}`)).data, {
        optimisticData: (current) => ({
          ...current,
          total: current.total - 1,
          today: current.today - 1,
          monthly: current.monthly.map((count, i) => (i === month ? count - 1 : count)),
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
  const priceHint = data.price === null ? t('baco.stats.noPrice') : t('baco.stats.perBaco', { price: formatMoney(data.price, i18n.language) });
  const yearCount = data.monthly.reduce((sum, count) => sum + count, 0);
  const since = toDate(data.todayFrom).toLocaleString(i18n.language, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* The glass on the page itself, no card behind it */}
        <section className="flex flex-col items-center justify-center gap-6 px-6 py-6 text-center">
          <h1 className="text-2xl font-bold sm:text-3xl">{t('baco.title')}</h1>

          <div className="relative flex size-56 items-center justify-center sm:size-64">
            {/* A soft white glow, and a few things floating around */}
            <span aria-hidden="true" className="absolute -inset-10 rounded-full bg-radial from-white via-white/60 to-transparent to-70% blur-md admin-dark:from-white/15 admin-dark:via-white/5" />
            <span aria-hidden="true" className="baco-drift absolute left-3 top-6 text-3xl">🍋</span>
            <span aria-hidden="true" className="baco-drift absolute bottom-8 right-2 text-2xl [animation-delay:-1.2s]">🧊</span>
            <span aria-hidden="true" className="baco-drift absolute right-8 top-2 text-xl [animation-delay:-2.1s]">✨</span>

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
                  className={`block select-none text-[7rem] leading-none drop-shadow-[0_10px_12px_rgb(0_0_0/0.18)] transition-transform duration-200 group-hover:-rotate-12 group-hover:scale-110 sm:text-[8.5rem] ${clicks ? 'baco-squish' : ''}`}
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
                className="baco-peek pointer-events-none absolute -top-6 text-3xl"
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
          <Figure label={t('baco.stats.todaySpent')} value={money(data.today)} hint={priceHint} Icon={Wallet} />
          <Figure label={t('baco.stats.yearCount')} value={yearCount.toLocaleString(i18n.language)} hint={t('baco.stats.inYear', { year: data.year })} Icon={CalendarDays} />
          <Figure label={t('baco.stats.yearSpent')} value={money(yearCount)} hint={data.price === null ? priceHint : t('baco.stats.inYear', { year: data.year })} Icon={GlassWater} />
        </div>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <MonthlyBacos year={data.year} monthly={data.monthly} price={data.price} />

        {/* No higher than the chart next to it; the rows scroll */}
        <section className="flex max-h-80 flex-col rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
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
