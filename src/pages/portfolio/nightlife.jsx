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

function Nightlife() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto bg-linear-to-b from-neutral-900 to-neutral-950">
      <Seo page="nightlife" />
      {/* HOOK — the room, at its most characteristic */}
      <PortfolioHero
        imageSrc={heroImg}
        eyebrowPrefix={t('portfolio.nightlifeHero.eyebrowPrefix', 'We\'re a')}
        eyebrowAccent={t('portfolio.nightlifeHero.eyebrowAccent', 'nightlife photography crew')}
        headline1={t('portfolio.nightlifeHero.headline1', 'The night,')}
        headline2={t('portfolio.nightlifeHero.headline2', 'captured.')}
        ctaButton1Label={t('portfolio.work.nightTitle1', 'Festival photography')}
        ctaButton1Href="#work-festival"
        ctaButton2Label={t('portfolio.work.nightTitle2', 'Nightlife photography')}
        ctaButton2Href="#work-nightlife"
        badgeLabel={t('portfolio.nightlifeHero.badge', 'Nightlife')}
        badgeRepeats={2}
      />

      {/* CREDENTIALS — what we shoot and who for, same beat as corporate */}
      <NightlifeIntro />

      {/* PROOF — the work itself, now earned rather than led with */}
      <div id="work-festival">
        <WorkSection
          prtfTitle="night"
          count={0}
          eyebrow={t('portfolio.work.eyebrow', 'Portfolio')}
          title={t('portfolio.work.nightTitle1', 'Festival photography')}
        />
      </div>

      {/* HOW — the actual timeline of a shoot night */}
      <Philosophy />

      {/* WHAT YOU CAN BOOK — now that trust is established */}
      <div id="services">
        <NightlifeServices />
      </div>

      {/* PROOF — the work itself, now earned rather than led with */}
      <div id="work-nightlife">
        <WorkSection
          prtfTitle="night"
          count={1}
          eyebrow={t('portfolio.work.eyebrow', 'Portfolio')}
          title={t('portfolio.work.nightTitle2', 'Nightlife photography')}
        />
      </div>

      {/* RECOGNITION — quiet press credit strip */}
      <VideoPhoneShowcase prtfTitle="night" />

      <ContactForm variant="black" />
    </div>
  );
}

export default Nightlife;
