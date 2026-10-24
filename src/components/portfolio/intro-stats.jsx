import { useTranslation } from 'react-i18next';
import { cascadeStyle } from '../../lib/use-cascade.js';

// Shown in the event and nightlife intros and on the about page.
const STATS = [
  { value: '750k', key: 'photos', fallback: 'Photos' },
  { value: '750', key: 'events', fallback: 'Events' },
  { value: '10', key: 'years', fallback: 'Years of experience' },
  { value: '75', key: 'clients', fallback: 'Happy clients' },
];

/**
 * IntroStats
 * Ruled row of big tabular figures, shared by the corporate and nightlife
 * intros (and the about page). `dark` switches the label color for the
 * nightlife page's dark background; `className` sets the spacing above it.
 * `compact`: a smaller row of three (no "happy clients") that sits inside
 * a portfolio intro's copy column, under the description. There it takes
 * part in the intro's cascade: pass `revealed` and the step of the first
 * stat (`cascadeFrom`); each following stat is one step later.
 * `texts`: the translation keys of a page's own figures and names
 * (`<texts>.photosValue`, `<texts>.photos`, ...), so that page can edit
 * them in the admin; without it every page shares the defaults above.
 */
export default function IntroStats({ dark = false, compact = false, className = 'mt-26', revealed, cascadeFrom, texts }) {
  const { t } = useTranslation();
  const stats = compact ? STATS.filter((s) => s.key !== 'clients') : STATS;

  return (
    <dl
      className={`${className} grid ${
        compact ? 'grid-cols-3 gap-x-6' : 'grid-cols-2 gap-x-8 gap-y-8 lg:flex lg:justify-between'
      }`}
      {...(compact ? {} : { 'data-aos': 'fade-up' })}
    >
      {stats.map((s, i) => {
        const sharedLabel = t(`portfolio.introStats.${s.key}`, s.fallback);
        const label = texts ? t(`${texts}.${s.key}`, sharedLabel) : sharedLabel;
        const value = texts ? t(`${texts}.${s.key}Value`, s.value) : s.value;

        return (
          <div
            key={s.key}
            className={compact ? 'text-center' : 'py-4 text-center lg:text-left'}
            style={cascadeFrom === undefined ? undefined : cascadeStyle(revealed, cascadeFrom + i)}
          >
            <dt className="sr-only">{label}</dt>
            <dd>
              <span
                className={`font-black tabular-nums tracking-tight ${
                  compact ? 'text-3xl md:text-4xl' : 'text-5xl md:text-6xl'
                }`}
              >
                {value}
                <span className="gold-text">+</span>
              </span>
              <span
                className={`block font-black uppercase ${
                  compact ? 'mt-1 text-[10px] tracking-[0.15em]' : 'mt-2 text-xs tracking-[0.2em]'
                } ${
                  dark ? 'text-white/50' : 'text-neutral-500'
                }`}
              >
                {label}
              </span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
