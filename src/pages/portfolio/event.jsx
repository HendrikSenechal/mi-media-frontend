import { useTranslation } from 'react-i18next';

import heroImg from '../../assets/landing/event.jpg';
import Seo from '../../components/general/seo.jsx';
import PortfolioHero from '../../components/portfolio/portfolio-hero.jsx';
import WorkSection from '../../components/portfolio/work-section.jsx';
import CorporateIntro from '../../components/portfolio/corporate-intro.jsx';
import CorporateServices from '../../components/portfolio/corporate-services.jsx';
import VideoShowcase from '../../components/portfolio/video-showcase.jsx';
import ContactForm from '../../components/contact-form.jsx';

function Event() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto bg-white text-neutral-900">
      <Seo page="event" />
      {/* HOOK — the room, at its most characteristic */}
      <PortfolioHero
        imageSrc={heroImg}
        eyebrowPrefix={t('portfolio.eventHero.eyebrowPrefix', 'We\'re an')}
        eyebrowAccent={t('portfolio.eventHero.eyebrowAccent', 'event & corporate photography crew')}
        headline1={t('portfolio.eventHero.headline1', 'Every event,')}
        headline2Accent={t('portfolio.eventHero.headline2Accent', 'professionally')}
        headline2={t('portfolio.eventHero.headline2', 'captured.')}
        ctaButton1Label={t('portfolio.work.eventTitle1', 'Event photography')}
        ctaButton1Href="#work-event"
        ctaButton2Label={t('portfolio.work.eventTitle2', 'Corporate photography')}
        ctaButton2Href="#work-corporate"
        badgeLabel={t('portfolio.eventHero.badge', 'Event & Corporate')}
      />

      {/* CREDENTIALS — stats and clients corporate buyers check first */}
      <div id="services">
        <CorporateIntro />
      </div>

      {/* PROOF — the work itself */}
      <div id="work-event">
        <WorkSection
          prtfTitle="event"
          count={0}
          eyebrow={t('portfolio.work.eyebrow', 'Portfolio')}
          title={t('portfolio.work.eventTitle1', 'Event photography')}
          bgClassName="bg-[#ededed]"
          dark={false}
        />
      </div>

      {/* WHAT YOU CAN BOOK — service index with hover preview */}
      <div id="book">
        <CorporateServices />
      </div>

      <div id="work-corporate">
        <WorkSection
          prtfTitle="event"
          count={1}
          eyebrow={t('portfolio.work.eyebrow', 'Portfolio')}
          title={t('portfolio.work.eventTitle2', 'Corporate photography')}
          bgClassName="bg-[#ededed]"
          dark={false}
        />
      </div>

      {/* RECOGNITION — quiet proof, same beat as the nightlife page */}
      <VideoShowcase prtfTitle="event" dark={false} />

      <ContactForm />
    </div>
  );
}

export default Event;
