import { useTranslation } from 'react-i18next';

// Shown in both the corporate and the nightlife intro.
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
 */
export default function IntroStats({ dark = false, className = 'mt-26' }) {
  const { t } = useTranslation();

  return (
    <dl className={`${className} grid grid-cols-2 gap-x-8 gap-y-8 lg:flex lg:justify-between`} data-aos="fade-up">
      {STATS.map((s) => {
        const label = t(`portfolio.introStats.${s.key}`, s.fallback);

        return (
          <div key={s.key} className="py-4">
            <dt className="sr-only">{label}</dt>
            <dd>
              <span className="text-5xl md:text-6xl font-black tabular-nums tracking-tight">
                {s.value}
                <span className="gold-text">+</span>
              </span>
              <span
                className={`mt-2 block text-xs font-black uppercase tracking-[0.2em] ${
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
