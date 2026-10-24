import { useTranslation } from 'react-i18next';
import { useCascade, cascadeStyle } from '../../lib/use-cascade.js';
import { useShrinkWrap } from '../../lib/use-shrink-wrap.js';
import { nightlifeLogos } from '../../api/clients.js';
import LogoMark from '../general/logo-mark.jsx';
import IntroStats from './intro-stats.jsx';
import ContactLink from '../general/contact-link.jsx';
import crowdPhoto from '../../assets/prtf-night/sized/prtf-night-21.jpg';
import stagePhoto from '../../assets/prtf-night/sized/prtf-night-23.jpg';
import { imageProps } from '../../api/page-images.js';

/**
 * NightlifeIntro
 * Opening beat of the nightlife page, the dark counterpart of CorporateIntro:
 * copy left, photo pair right, then the nightlife client logos. Same faint
 * grid as the corporate page, drawn in white for the dark background.
 * Below lg the copy is centred, the stats sit compact under the
 * description and the CTA moves under the client logos.
 */
// `images`: [crowd, stage] from the backend; falls back to the bundled photos
export default function NightlifeIntro({ images = [] }) {
  const { t } = useTranslation();
  // Title animates on its own; the description, each stat and the CTA
  // cascade in after it. Both are triggered by the title coming into view,
  // and the cascade starts two steps late so the title leads.
  const [copyRef, revealed] = useCascade();
  // Keeps the gold rules next to the clients heading when it wraps
  const clientsTitleRef = useShrinkWrap();

  return (
    <section id="intro" className="relative overflow-hidden text-white py-20 md:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
          backgroundSize: '80px 80px',
          maskImage: 'linear-gradient(to bottom, black, transparent 75%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 75%)',
        }}
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
        {/* INTRO — copy left, photo pair right */}
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-10 items-center">
          <div className="lg:col-span-6 text-center lg:text-left">
            <div ref={copyRef} data-aos="fade-up" data-aos-duration="600">
              <div className="mb-6 inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.35em]">
                <span className="h-px w-10 gold-bg" />
                <p className="gold-text">
                  {/* Shorter label on mobile */}
                  <span className="lg:hidden">{t('portfolio.nightlifeIntro.eyebrowShort', 'Clubs, parties & festivals')}</span>
                  <span className="hidden lg:inline">{t('portfolio.nightlifeIntro.eyebrow', 'For clubs, parties & festivals')}</span>
                </p>
                <span className="h-px w-10 gold-bg lg:hidden" />
              </div>
              <h2 className="text-3xl md:text-4xl lg:text-[2.75rem] font-black uppercase leading-[1.05] tracking-tight">
                {t('portfolio.nightlifeIntro.title', 'Photos of your night')}
                <br />
                {t('portfolio.nightlifeIntro.lead2', 'In our unique style.')}
              </h2>
            </div>
            <p style={cascadeStyle(revealed, 2)} className="mx-auto mt-6 max-w-xl text-lg lg:mx-0 leading-relaxed text-white/60">
              {t(
                'portfolio.nightlifeIntro.copy',
                'Club nights, parties and festivals — shot from inside the crowd. Images for your socials, aftermovies and promotion. We have worked with Tomorrowland, Pukkelpop, IKON Antwerp, Kokorico and Charlatan, among others.',
              )}
            </p>

            {/* Stats - compact, under the description */}
            <IntroStats dark compact className="mx-auto mt-8 max-w-md lg:mx-0" revealed={revealed} cascadeFrom={3} texts="portfolio.nightlifeStats" />
            {/* Desktop: CTA under the copy; below lg it moves under the logos */}
            <div className="mt-8 hidden lg:block" style={cascadeStyle(revealed, 6)}>
              <ContactLink>
                {t('portfolio.nightlifeCta.intro', 'Plan your night')}
              </ContactLink>
            </div>
          </div>

          <div className="lg:col-span-6 relative mb-8 sm:mb-0" data-aos="fade-left" data-aos-duration="800">
            <div className="relative ml-auto w-[88%] aspect-4/3 overflow-hidden rounded-sm">
              <img
                {...imageProps(images[0], crowdPhoto, t('portfolio.nightlifeIntro.photoAlt', 'Crowd at a nightlife event'), '(min-width: 1024px) 45vw, 90vw')}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-8 left-0 sm:-bottom-10 sm:-left-8 w-[44%] aspect-4/3 overflow-hidden rounded-sm shadow-lg shadow-black/50">
              <img
                {...imageProps(images[1], stagePhoto, t('portfolio.nightlifeIntro.photo2Alt', 'Artist on stage at a nightlife event'), '(min-width: 1024px) 22vw, 40vw')}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* CLIENTS — the logos are white-on-transparent, so they sit on the
            dark background as-is */}
        <div className="mt-20" data-aos="fade-up">
          <div className="mb-14 flex items-center justify-center gap-3 text-xs font-black uppercase tracking-[0.35em]">
            <span className="h-px w-10 gold-bg" />
            <p ref={clientsTitleRef} className="gold-text text-center">
              {t('portfolio.nightlifeIntro.clientsTitle', 'Our clients')}
            </p>
            <span className="h-px w-10 gold-bg" />
          </div>
          <ul className="mx-auto flex max-w-[66rem] flex-wrap [--logo:1.75rem] md:[--logo:2.25rem] items-center justify-center gap-x-12 gap-y-10 md:gap-x-16 md:gap-y-12">
            {nightlifeLogos.map((ref) => {
              const logo = <LogoMark src={ref.img} alt={ref.name} className="opacity-70 transition-opacity duration-300 hover:opacity-100" />;

              return (
                <li key={ref.name}>
                  {ref.href ? (
                    <a href={ref.href} target="_blank" rel="noopener noreferrer" aria-label={ref.name}>
                      {logo}
                    </a>
                  ) : logo}
                </li>
              );
            })}
          </ul>

          {/* Mobile: CTA under the logos, part of the same fade-in */}
          <div className="mt-14 flex justify-center lg:hidden">
            <ContactLink>
              {t('portfolio.nightlifeCta.intro', 'Plan your night')}
            </ContactLink>
          </div>
        </div>
      </div>
    </section>
  );
}
