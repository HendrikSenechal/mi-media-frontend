import { useTranslation } from 'react-i18next';

import heroImg from '../../assets/landing/nightlife.jpg';
import Seo from '../../components/general/seo.jsx';
import PortfolioHero from '../../components/portfolio/portfolio-hero.jsx';
import WorkSection from '../../components/portfolio/work-section.jsx';
import NightlifeIntro from '../../components/portfolio/nightlife-intro.jsx';
import Philosophy from '../../components/portfolio/philosophy.jsx';
import NightlifeServices from '../../components/portfolio/nightlife-services.jsx';
import ContactForm from '../../components/contact-form.jsx';
import VideoPhoneShowcase from '../../components/portfolio/video-phone-showcase.jsx';
import { usePageImages, workPhotos as combineWorkPhotos } from '../../api/page-images.js';

function Nightlife() {
  const { t } = useTranslation();
  // Images managed in the admin; until they load (or without a backend) every
  // section shows the photos bundled with the site
  const images = usePageImages('nightlife');
  const workPhotos = combineWorkPhotos(images, 'work-festival', 'work-nightlife');

  return (
    <div className="mx-auto bg-linear-to-b from-neutral-900 to-neutral-950">
      <Seo page="nightlife" />
      {/* HOOK — the room, at its most characteristic */}
      <PortfolioHero
        image={images?.hero?.[0]}
        imageSrc={heroImg}
        imageAlt={t('portfolio.nightlifeHero.imageAlt', 'Crowd and lights at a club night, photographed by Mirco Photo')}
        eyebrowPrefix={t('portfolio.nightlifeHero.eyebrowPrefix', 'We\'re a')}
        eyebrowAccent={t('portfolio.nightlifeHero.eyebrowAccent', 'nightlife photography crew')}
        headline1={t('portfolio.nightlifeHero.headline1', 'The night,')}
        headline2={t('portfolio.nightlifeHero.headline2', 'captured.')}
        ctaButton1Label={t('portfolio.nightlifeHero.button1', 'Festival photography')}
        ctaButton1Href="#work-festival"
        ctaButton2Label={t('portfolio.nightlifeHero.button2', 'Nightlife photography')}
        ctaButton2Href="#work-nightlife"
        badgeLabel={t('portfolio.nightlifeHero.badge', 'Nightlife')}
        badgeRepeats={2}
      />

      {/* CREDENTIALS — what we shoot and who for, same beat as corporate */}
      <NightlifeIntro images={images?.intro} />

      {/* PROOF — the work itself, now earned rather than led with */}
      <div id="work-festival">
        <WorkSection
          prtfTitle="night"
          count={0}
          eyebrow={t('portfolio.work.nightEyebrow1', 'Portfolio')}
          title={t('portfolio.work.nightTitle1', 'Festival photography')}
          photos={workPhotos}
        />
      </div>

      {/* HOW — the actual timeline of a shoot night */}
      <Philosophy images={images?.socials} avatars={images?.['social-avatars']} />

      {/* WHAT YOU CAN BOOK — now that trust is established */}
      <div id="services">
        <NightlifeServices images={images?.services} />
      </div>

      {/* PROOF — the work itself, now earned rather than led with */}
      <div id="work-nightlife">
        <WorkSection
          prtfTitle="night"
          count={1}
          eyebrow={t('portfolio.work.nightEyebrow2', 'Portfolio')}
          title={t('portfolio.work.nightTitle2', 'Nightlife photography')}
          photos={workPhotos}
        />
      </div>

      {/* RECOGNITION — quiet press credit strip */}
      <VideoPhoneShowcase prtfTitle="night" posters={images?.['video-covers']} videos={images?.videos} />

      <ContactForm variant="black" />
    </div>
  );
}

export default Nightlife;
