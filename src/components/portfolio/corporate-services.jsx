import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ContactLink from '../general/contact-link.jsx';
import { useCascade, cascadeStyle } from '../../lib/use-cascade.js';
import eventCoverage from '../../assets/prtf-event/prtf-event-5.jpg';
import conference from '../../assets/prtf-event/prtf-event-33.jpg';
import headshot from '../../assets/prtf-event/prtf-event-29.jpg';
import teamPhoto from '../../assets/prtf-event/prtf-event-39.jpg';
import promo from '../../assets/prtf-event/prtf-event-18.jpg';
import photobooth from '../../assets/prtf-night/services/photobooth.jpg';
import { imageProps } from '../../api/page-images.js';

/**
 * CorporateServices
 * The "what you can book" beat for the event & corporate page. Same
 * content role as the nightlife Services iris strip, but laid out like a
 * printed service index: a numbered list of bold titles on the left and
 * one large framed photo on the right that crossfades (plain fade, no
 * zoom) to the active service. The list cycles on its own every
 * CYCLE_MS; hovering the section pauses it, and hovering/focusing an item
 * selects it and restarts the timer from there. One item is always active
 * so the frame is never empty. Below lg the same thing runs stacked: a
 * crossfading frame (with a progress bar for the cycle) above the index,
 * and a tap selects an item instead of a hover.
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

// `images`: the 6 service photos from the backend, in card order; falls back
// to the bundled photos
export default function CorporateServices({ images = [] }) {
  const { t } = useTranslation();
  const services = useCorporateServices(t).map((s, i) => ({ ...s, photo: imageProps(images[i], s.image, s.title) }));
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

  // The whole index reveals at once, as soon as its first item scrolls into
  // view, with the items cascading in one after the other (instead of each
  // waiting for its own scroll position). Same trigger zone as the site's
  // data-aos observer (see layout.jsx).
  const [firstItemRef, revealed] = useCascade();

  // Crossfading photo frame for the active service, shared by the stacked
  // mobile layout and the sticky lg+ column.
  const frameImages = (
    <>
      {services.map((s, i) => (
        <img
          key={s.title}
          {...s.photo}
          // Full width below lg, the sticky column (5/12) from lg
          sizes={s.photo.sizes && '(min-width: 1024px) 40vw, 100vw'}
          alt={activeIndex === i ? s.photo.alt : ''}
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
    </>
  );

  // Time until the next service, restarted on every change; pauses with
  // the cycle. Shown under the frame on both layouts.
  const progressBar = (
    <div className="mt-2 h-0.5 overflow-hidden rounded-full bg-neutral-200">
      <div
        key={activeIndex}
        className="h-full gold-bg animate-cycle-progress"
        style={{ animationDuration: `${CYCLE_MS}ms`, animationPlayState: paused ? 'paused' : 'running' }}
      />
    </div>
  );

  return (
    <section className="bg-white text-neutral-900 py-20 md:py-28">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Left-aligned header, matching CorporateIntro */}
        <div className="mb-8 lg:mb-14" data-aos="fade-up">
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
          className="grid gap-6 lg:grid-cols-12 lg:gap-14"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          // Keyboard focus pauses; a tap also focuses an item, but on touch
          // the list should keep cycling from the tapped item.
          onFocus={(e) => e.target.matches(':focus-visible') && setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {/* PREVIEW FRAME — below lg, stacked above the index; fades in
              like the lg+ frame does */}
          <div className="lg:hidden" data-aos="fade-up" data-aos-duration="600">
            <div className="relative aspect-16/10 overflow-hidden rounded-sm shadow-md">{frameImages}</div>
            {progressBar}
          </div>

          {/* INDEX */}
          <ol className="lg:col-span-7 space-y-1">
            {services.map((s, i) => {
              const isActive = activeIndex === i;

              return (
                // Reveal via inline style (not className), so the active
                // item's class changes never touch it.
                <li key={s.title} ref={i === 0 ? firstItemRef : undefined} style={cascadeStyle(revealed, i)}>
                  <div
                    tabIndex={0}
                    onMouseEnter={() => setActiveIndex(i)}
                    onFocus={() => setActiveIndex(i)}
                    onClick={() => setActiveIndex(i)}
                    className={`cursor-pointer rounded-sm px-4 py-2.5 outline-none transition-colors duration-300 lg:cursor-default lg:px-6 lg:py-5
                      ${isActive ? 'bg-neutral-100' : ''}`}
                  >

                    <div className="flex items-baseline gap-5">
                      <span className="w-8 shrink-0 text-sm font-black tabular-nums gold-text">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <h3
                          className={`text-2xl md:text-3xl lg:text-4xl font-black uppercase tracking-tight transition-transform duration-500
                          ${isActive ? 'lg:translate-x-2' : 'text-neutral-400'}`}
                        >
                          <span className={isActive ? 'gold-text' : ''}>{s.title}</span>
                        </h3>

                        {/* Copy — expands for the active item */}
                        <div
                          className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out
                          ${isActive ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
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
            <div className="sticky top-28" data-aos="fade-left" data-aos-duration="800">
              <div className="relative aspect-4/5 overflow-hidden rounded-sm shadow-2xl">{frameImages}</div>
              {progressBar}
            </div>
          </div>
        </div>

        {/* CTA joins the index cascade, right after the last item */}
        <div
          className="mt-12 flex justify-center lg:block"
          style={cascadeStyle(revealed, services.length)}
        >
          <ContactLink light>
            {t('portfolio.corporateCta.services', 'Get a quote')}
          </ContactLink>
        </div>
      </div>
    </section>
  );
}
