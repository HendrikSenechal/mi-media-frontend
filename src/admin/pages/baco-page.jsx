import { useState } from 'react';
import useSWR from 'swr';
import { GlassWater } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';

// What flies out of the glass on a click, picked at random
const POPS = ['🥃', '🍋', '✨', '🎉', '🥂', '🧊'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// The stored times are UTC ("2026-11-02 21:14:03")
const toDate = (value) => new Date(`${value.replace(' ', 'T')}Z`);

/**
 * The Baco counter: a cookie clicker with a cocktail. Every click is one
 * more Baco for Mirco, saved with its time and who clicked; everyone signed
 * in shares the same count.
 */
export default function BacoPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  // Others count too: look again now and then
  const { data, error, mutate } = useSWR('baco', api.getById, { refreshInterval: 15000 });
  const [clickError, setClickError] = useState(null);
  // Each click's emoji and "+1", flying up from the glass until their
  // animation ends, each its own way (sideways and turning)
  const [pops, setPops] = useState([]);
  // Raised on every click: restarts the glass's squish
  const [clicks, setClicks] = useState(0);

  if (error) return <div className="p-6"><ErrorMessage error={error} /></div>;
  if (!data) return <Loader />;

  const click = async () => {
    setClickError(null);
    const pop = { id: Date.now() + Math.random(), emoji: pick(POPS), dx: `${Math.round(Math.random() * 160 - 80)}px`, rot: `${Math.round(Math.random() * 70 - 35)}deg` };
    setPops((list) => [...list, pop]);
    setClicks((n) => n + 1);
    try {
      // Counts at once, then takes the saved count and times from the backend
      await mutate(() => api.post('baco', { arg: {} }), {
        optimisticData: (current) => ({ ...current, total: current.total + 1 }),
        rollbackOnError: true,
        revalidate: false,
      });
    } catch (err) {
      setClickError(err);
    }
  };

  const time = (value) =>
    toDate(value).toLocaleString(i18n.language, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-col items-center gap-6 rounded-card bg-white admin-dark:bg-neutral-800 px-6 py-10 text-center shadow-sm">
        <h1 className="text-2xl font-bold sm:text-3xl">{t('baco.title')}</h1>

        <div className="relative flex size-56 items-center justify-center sm:size-64">
          {/* A soft glow in the theme's colours, and a few things floating around */}
          <span aria-hidden="true" className="absolute inset-4 rounded-full bg-radial from-gold-200/35 via-gold-300/10 to-transparent blur-sm" />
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

          {pops.map((pop) => (
            <span
              key={pop.id}
              aria-hidden="true"
              style={{ '--dx': pop.dx, '--rot': pop.rot }}
              onAnimationEnd={() => setPops((list) => list.filter((p) => p !== pop))}
              className="baco-pop pointer-events-none absolute left-1/2 top-6 flex items-center gap-1 text-3xl"
            >
              {pop.emoji}
              <span className="text-xl font-extrabold text-gold-200">+1</span>
            </span>
          ))}
        </div>

        <div>
          <p className="text-6xl font-bold tabular-nums" aria-live="polite">{data.total.toLocaleString(i18n.language)}</p>
          <p className="mt-1 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('baco.total', { count: data.total })}</p>
        </div>

        <ErrorMessage error={clickError} />
      </section>

      <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <h2 className="mb-3 text-lg font-bold">{t('baco.recent')}</h2>
        {data.recent.length === 0 ? (
          <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('baco.none')}</p>
        ) : (
          <ol className="divide-y divide-neutral-100 admin-dark:divide-neutral-700">
            {data.recent.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm">
                <GlassWater className="size-4 shrink-0 text-gold-200" />
                <time dateTime={toDate(item.clickedAt).toISOString()} className="tabular-nums">{time(item.clickedAt)}</time>
                <span className="ml-auto truncate text-neutral-500 admin-dark:text-neutral-400">{item.clickedBy ?? t('baco.unknown')}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
