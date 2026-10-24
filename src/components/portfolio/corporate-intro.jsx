import { useTranslation } from 'react-i18next';
import { useCascade, cascadeStyle } from '../../lib/use-cascade.js';
import { useShrinkWrap } from '../../lib/use-shrink-wrap.js';
import { corporateClients } from '../../api/clients.js';
import LogoMark from '../general/logo-mark.jsx';
import IntroStats from './intro-stats.jsx';
import ContactLink from '../general/contact-link.jsx';
import groupPhoto from '../../assets/prtf-event/prtf-event-21.jpg';
import networkingPhoto from '../../assets/prtf-event/prtf-event-25.jpg';
import { imageProps } from '../../api/page-images.js';

/**
 * CorporateIntro
 * The "can we trust these people with our brand?" beat for the event &
 * corporate page, replacing the nightlife-style Services iris strip here.
 * Deliberately sober compared to the nightlife-derived sections: a faint
 * architectural grid, generous whitespace instead of glows, a left-aligned
 * editorial header, numbers set large and tabular, and a quiet client
 * logo wall — laid out for a comms/HR/procurement reader. Below lg the
 * copy is centred, the stats sit compact under the description and the
 * CTA moves under the client logos.
 */

// `images`: [group, networking] from the backend; falls back to the bundled photos
export default function CorporateIntro({ images = [] }) {
  const { t } = useTranslation();
  // Title animates on its own; the description, each stat and the CTA
  // cascade in after it. Both are triggered by the title coming into view,
  // and the cascade starts two steps late so the title leads.
  const [copyRef, revealed] = useCascade();
  // Keeps the gold rules next to the clients heading when it wraps
  const clientsTitleRef = useShrinkWrap();

  return (
    <section className="relative overflow-hidden bg-white text-neutral-900 py-20 md:py-28">
      {/* Faint architectural grid — reads "business", not "club" */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)',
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
              <p className="mb-6 inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.35em] text-neutral-500">
                <span className="h-px w-10 gold-bg" />
                <p className="gold-text">
                  {t('portfolio.corporateIntro.eyebrow', 'For companies & events')}
                </p>
                <span className="h-px w-10 gold-bg lg:hidden" />
              </p>
              <h2 className="text-3xl md:text-4xl lg:text-[2.75rem] font-black uppercase leading-[1.05] tracking-tight">
                {t('portfolio.corporateIntro.title', 'Photos for your brand')}
                <br />
                {t('portfolio.corporateIntro.lead2', 'In our unique style.')}
              </h2>
            </div>
            <p style={cascadeStyle(revealed, 2)} className="mx-auto mt-6 max-w-xl text-lg lg:mx-0 leading-relaxed text-neutral-600">
              {t(
                'portfolio.corporateIntro.copy',
                'Conferences, award nights, team buildings and portraits — shot in our unique style. Images that strengthen your marketing and brand. We have worked with Brussels Airlines, PwC and DPG Media, among others.',
              )}
            </p>

            {/* Stats - compact, under the description */}
            <IntroStats compact className="mx-auto mt-8 max-w-md lg:mx-0" revealed={revealed} cascadeFrom={3} texts="portfolio.eventStats" />
            {/* Desktop: CTA under the copy; below lg it moves under the logos */}
            <div className="mt-8 hidden lg:block" style={cascadeStyle(revealed, 6)}>
              <ContactLink light>
                {t('portfolio.corporateCta.intro', 'Plan your shoot')}
              </ContactLink>
            </div>
          </div>

          <div className="lg:col-span-6 relative mb-8 sm:mb-0" data-aos="fade-left" data-aos-duration="800">
            <div className="relative ml-auto w-[88%] aspect-4/3 overflow-hidden rounded-sm">
              <img
                {...imageProps(images[0], groupPhoto, t('portfolio.corporateIntro.photoAlt', 'Group portrait of executives outside a corporate venue'), '(min-width: 1024px) 45vw, 90vw')}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-8 left-0 sm:-bottom-10 sm:-left-8 w-[44%] aspect-4/3 overflow-hidden rounded-sm shadow-lg">
              <img
                {...imageProps(images[1], networkingPhoto, t('portfolio.corporateIntro.photo2Alt', 'Guests networking at a corporate reception'), '(min-width: 1024px) 22vw, 40vw')}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* CLIENTS — the reference PNGs are white-on-transparent, so
            brightness-0 turns them black for this light background */}
        <div className="mt-20" data-aos="fade-up">
          <p className="mb-14 flex items-center justify-center gap-3 text-xs font-black uppercase tracking-[0.35em] text-neutral-500">
            <span className="h-px w-10 gold-bg" />
            <p ref={clientsTitleRef} className="gold-text text-center">
              {t('portfolio.corporateIntro.clientsTitle', 'Our clients')}
            </p>
            <span className="h-px w-10 gold-bg" />
          </p>
          <ul className="mx-auto flex max-w-[66rem] flex-wrap [--logo:1.75rem] md:[--logo:2.25rem] items-center justify-center gap-x-12 gap-y-10 md:gap-x-16 md:gap-y-12">
            {corporateClients.map((ref) => {
              const logo = <LogoMark src={ref.img} alt={ref.name} className="brightness-0 opacity-60 transition-opacity duration-300 hover:opacity-80" />;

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
            <ContactLink light>
              {t('portfolio.corporateCta.intro', 'Plan your shoot')}
            </ContactLink>
          </div>
        </div>
      </div>
    </section>
  );
}
