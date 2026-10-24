import { useTranslation } from 'react-i18next';
import pressPic from '../assets/about/crew/presspic-mirco.jpg';
import SocialLinks from './general/social-links.jsx';
import ContactLink from './general/contact-link.jsx';
import IntroStats from './portfolio/intro-stats.jsx';
import { useContact } from '../api/site.js';
import { imageProps } from '../api/page-images.js';

/**
 * AboutSection
 * Opening of the about page, in the corporate intro's style: faint grid,
 * copy left with a gold-rule eyebrow, portrait right, then the shared stats
 * row. Top padding clears the fixed navbar, since this page has no hero.
 */
// `portrait`: the photo from the backend; falls back to the bundled one
export default function AboutSection({ titleAs: Title = 'h2', portrait }) {
  const { t } = useTranslation();
  const contact = useContact();

  return (
    <section id="about" className="relative overflow-hidden bg-white text-neutral-900 pt-28 pb-28 md:pt-32 md:pb-36">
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
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-10 items-center">
          {/* Copy */}
          <div className="lg:col-span-7" data-aos="fade-up">
            <div className="mb-6 inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.35em]">
              <span className="h-px w-10 gold-bg" />
              <p className="gold-text">{t('home.about.subtitle')}</p>
            </div>
            <Title className="text-4xl md:text-5xl lg:text-6xl font-black uppercase leading-[1.05] tracking-tight">
              {t('home.about.title')}
            </Title>

            <div className="mt-6 max-w-xl space-y-4 text-lg leading-relaxed text-neutral-600 pe-6">
              <p>{t('home.about.descriptionParagraph1')}</p>
              <p>{t('home.about.descriptionParagraph2')}</p>
            </div>

            {/* Contact + socials */}
            <div className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-4 border-t border-neutral-200 pt-6 text-sm text-neutral-600">
              <p>
                <span className="font-black uppercase tracking-[0.2em] text-xs text-neutral-900">{t('footer.mail')}</span>{' '}
                <a href={`mailto:${contact.email}`} className="ml-2 transition-colors hover:text-gold-200">
                  {contact.email}
                </a>
              </p>
              <p>
                <span className="font-black uppercase tracking-[0.2em] text-xs text-neutral-900">{t('footer.region')}</span>
                <span className="ml-2">{t('footer.regionValue')}</span>
              </p>
              <SocialLinks className="gap-5" linkClassName="text-neutral-500 hover:text-gold-200" iconClassName="h-4.5 w-4.5" />
            </div>

            <ContactLink light className="mt-8">
              {t('aboutPage.cta.intro', 'Get in touch')}
            </ContactLink>
          </div>

          {/* Portrait */}
          <div className="lg:col-span-5" data-aos="fade-left" data-aos-duration="800">
            <div className="relative mx-auto w-[80%] max-w-sm lg:ml-auto lg:mr-0 lg:w-full aspect-3/4 overflow-hidden rounded-sm shadow-lg">
              <img
                {...imageProps(portrait, pressPic, 'Mirco Buyls', '(min-width: 1024px) 40vw, 80vw')}
                className="h-full w-full object-cover object-top"
              />
            </div>
          </div>
        </div>

        {/* STATS — same row as the corporate and nightlife intros */}
        <IntroStats className="mt-12" texts="portfolio.aboutStats" />
      </div>
    </section>
  );
}
