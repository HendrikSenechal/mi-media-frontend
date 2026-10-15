import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ContactLink from '../general/contact-link.jsx';
import eventCoverage from '../../assets/prtf-event/prtf-event-5.jpg';
import conference from '../../assets/prtf-event/prtf-event-33.jpg';
import headshot from '../../assets/prtf-event/prtf-event-29.jpg';
import teamPhoto from '../../assets/prtf-event/prtf-event-39.jpg';
import promo from '../../assets/prtf-event/prtf-event-18.jpg';
import photobooth from '../../assets/prtf-night/services/photobooth.jpg';

/**
 * CorporateServices
 * The "what you can book" beat for the event & corporate page. Same
 * content role as the nightlife Services iris strip, but laid out like a
 * printed service index: a numbered list of bold titles on the left and
 * one large framed photo on the right that crossfades (plain fade, no
 * zoom) to the active service. The list cycles on its own every
 * CYCLE_MS; hovering the section pauses it, and hovering/focusing an item
 * selects it and restarts the timer from there. One item is always active
 * so the frame is never empty. Below lg the preview frame is dropped and each item shows
 * its own photo inline with its copy always visible.
 */
const CYCLE_MS = 4500;

function useCorporateServices(t) {
  return [
    {
      title: t('portfolio.corporateServices.s1Title', 'Event coverage'),
      copy: t(
        'portfolio.corporateServices.s1Copy',
        'Photos of your conference, gala or company event.',
      ),
      image: eventCoverage,
    },
    {
      title: t('portfolio.corporateServices.s2Title', 'Conferences & keynotes'),
      copy: t(
        'portfolio.corporateServices.s2Copy',
        'Photos of speakers, panels and the audience.',
      ),
      image: conference,
    },
    {
      title: t('portfolio.corporateServices.s3Title', 'Headshots & portraits'),
      copy: t(
        'portfolio.corporateServices.s3Copy',
        'Portraits on location for your website, LinkedIn or press kit.',
      ),
      image: headshot,
    },
    {
      title: t('portfolio.corporateServices.s4Title', 'Team & group photos'),
      copy: t(
        'portfolio.corporateServices.s4Copy',
        'Photos of teams, departments or the whole company.',
      ),
      image: teamPhoto,
    },
    {
      title: t('portfolio.corporateServices.s5Title', 'Promotional content'),
      copy: t(
        'portfolio.corporateServices.s5Copy',
        'Photos and short videos for social media.',
      ),
      image: promo,
    },
    {
      title: t('portfolio.corporateServices.s6Title', 'Photobooth'),
      copy: t(
        'portfolio.corporateServices.s6Copy',
        'Rent a professional setup, with or without a photographer.',
      ),
      image: photobooth,
    },
  ];
}

export default function CorporateServices() {
  const { t } = useTranslation();
  const services = useCorporateServices(t);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Auto-advance. Keyed on activeIndex, so any manual selection restarts
  // the countdown instead of jumping on right after it.
  useEffect(() => {
    if (paused) return undefined;
    const timer = setTimeout(() => {
      setActiveIndex((i) => (i + 1) % services.length);
    }, CYCLE_MS);
    return () => clearTimeout(timer);
  }, [activeIndex, paused, services.length]);

  return (
    <section className="bg-white text-neutral-900 py-20 md:py-28">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Left-aligned header, matching CorporateIntro */}
        <div className="mb-14" data-aos="fade-up">
          <p className="mb-4 inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.35em] text-neutral-500">
            <span className="h-px w-10 gold-bg" />
            <p className="gold-text">
              {t('portfolio.corporateServices.eyebrow', 'Services')}
            </p>

          </p>
          <h2 className="text-4xl md:text-5xl font-black uppercase leading-tight tracking-tight">
            {t('portfolio.corporateServices.title', 'What do we offer?')}
          </h2>
        </div>

        <div
          className="grid gap-12 lg:grid-cols-12 lg:gap-14"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {/* INDEX */}
          <ol className="lg:col-span-7 space-y-10 lg:space-y-1">
            {services.map((s, i) => {
              const isActive = activeIndex === i;

              return (
                // data-aos stays on the <li>, whose className never changes:
                // AOS adds its `aos-animate` class straight to the DOM node,
                // and React rewriting a changing className would strip it
                // and fade the item back out on hover.
                <li
                  key={s.title}
                  data-aos="fade-up"
                  data-aos-duration="500"
                  data-aos-delay={i * 60}
                >
                  <div
                    tabIndex={0}
                    onMouseEnter={() => setActiveIndex(i)}
                    onFocus={() => setActiveIndex(i)}
                    className={`cursor-default rounded-sm outline-none transition-colors duration-300 lg:px-6 lg:py-5
                      ${isActive ? 'lg:bg-neutral-100' : ''}`}
                  >
                    {/* Inline photo — mobile/tablet only, replaces the preview frame */}
                    <img
                      src={s.image}
                      alt={s.title}
                      loading="lazy"
                      className="mb-5 aspect-16/10 w-full rounded-sm object-cover lg:hidden"
                    />

                    <div className="flex items-baseline gap-5">
                      <span className="w-8 shrink-0 text-sm font-black tabular-nums gold-text">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <h3
                          className={`text-2xl md:text-3xl lg:text-4xl font-black uppercase tracking-tight transition-transform duration-500
                          ${isActive ? 'lg:translate-x-2' : 'lg:text-neutral-400'}`}
                        >
                          <span className={isActive ? 'gold-text' : ''}>{s.title}</span>
                        </h3>

                        {/* Copy — always shown below lg, expands for the active item on lg */}
                        <div
                          className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out
                          ${isActive ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[1fr] opacity-100 lg:grid-rows-[0fr] lg:opacity-0'}`}
                        >
                          <p className="overflow-hidden">
                            <span className="block pt-3 max-w-lg leading-relaxed text-neutral-600 lg:translate-x-2 lg:pr-2">
                              {s.copy}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* PREVIEW FRAME — lg+ only, sticky while the index scrolls past */}
          <div className="hidden lg:block lg:col-span-5">
            <div className="sticky top-28 aspect-4/5 overflow-hidden rounded-sm shadow-2xl" data-aos="fade-left" data-aos-duration="800">
              {services.map((s, i) => (
                <img
                  key={s.title}
                  src={s.image}
                  alt={activeIndex === i ? s.title : ''}
                  aria-hidden={activeIndex !== i}
                  loading="lazy"
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out
                    ${activeIndex === i ? 'opacity-100' : 'opacity-0'}`}
                />
              ))}
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent p-6 pt-20">
                <p className="text-xs font-black uppercase tracking-[0.35em] text-white/70">
                  {String(activeIndex + 1).padStart(2, '0')} / {String(services.length).padStart(2, '0')}
                </p>
                <p className="mt-1 text-2xl font-black uppercase tracking-tight text-white">
                  {services[activeIndex].title}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12" data-aos="fade-up">
          <ContactLink light>
            {t('portfolio.corporateCta.services', 'Get a quote')}
          </ContactLink>
        </div>
      </div>
    </section>
  );
}
