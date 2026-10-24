import { useTranslation } from 'react-i18next';

import heroImg from '../../assets/landing/wedding.jpg';
import Seo from '../../components/general/seo.jsx';
import PortfolioHero from '../../components/portfolio/portfolio-hero.jsx';
import Process from '../../components/portfolio/process.jsx';
import WorkSection from '../../components/portfolio/work-section.jsx';
import WhyChooseUs from '../../components/portfolio/why-choose-us.jsx';
import Testimonials from '../../components/portfolio/testimonials.jsx';
import ContactForm from '../../components/contact-form.jsx';
import { usePageImages, workPhotos as combineWorkPhotos } from '../../api/page-images.js';
import { useSectionVisibility } from '../../api/section-visibility.js';

// Single source of truth for the contact form's non-text accents — icons,
// borders, focus rings, the selected-day highlight in the date/time
// pickers (all text inside the card is plain white instead, see
// CONTACT_LABEL below). Change this one value to retint all of them
// together: it's passed to ContactForm as accentColor, which exposes it as
// the --color-gold-200 CSS variable for that card, and every `gold-200`
// utility inside it (including inside the pickers) already reads that var.
// Darkened to roughly match (and a bit past) the card's own rendered
// surface (see ContactForm's pastel variant: backdrop-brightness-90
// backdrop-saturate-150 over rose-200 #fecdd3) rather than the lighter
// gradient tail color itself, so icons read as dark as the card instead of
// standing out as a bright highlight.
const CONTACT_ACCENT = '#c59196';

// The shared GoldButton is a blue-violet gradient (see index.css's "gold"
// palette) that would clash hard with this page's rose/peach pastel - this
// re-tints just the submit button to the same dusty-rose family as the
// card and its shadow (CONTACT_ACCENT, CONTACT_TITLE's rose-900 shadow)
// instead of touching GoldButton's default for every other page that uses it.
const CONTACT_SUBMIT_CLASSNAME = `bg-linear-to-r from-rose-300 to-rose-500 shadow-lg shadow-rose-900/20
  hover:from-rose-400 hover:to-rose-600 hover:shadow-xl hover:shadow-rose-900/30`;

// Real wedding coverage: the hero and both WorkSection batches draw from
// prtf-wedding/ - Marc & Nora's ceremony (batch 0, images 1-20) and Bart &
// Liesbeth's reception (batch 1, images 21-40).
// Elegant cursive accent (Parisienne, see index.css --font-script) used on
// this page's headline and section titles, to set the wedding page apart
// from the bold uppercase headings shared by the other portfolio pages.
// Overrides the uppercase/tracking/weight those shared headings normally
// hardcode, so the text renders in its natural (already-correct) casing.
const BASE_TITLE = 'font-script font-normal normal-case tracking-normal text-5xl md:text-6xl text-white';
const SCRIPT_HEADLINE = 'font-script font-normal normal-case tracking-normal leading-[1.05] text-6xl sm:text-7xl md:text-8xl lg:text-9xl';
const NORMAL_CASE_EYEBROW = 'text-sm font-semibold normal-case tracking-widest md:text-base';

// White title + a drop shadow blended into the section's own background
// (mix-blend-mode: overlay) instead of sitting flatly on top, so the
// shadow's darkness reacts to whatever's behind it rather than reading as
// a generic dark smudge. Each section gets a shadow tinted from a dark
// shade of its own background's hue, so it stays a "shadow" (darker,
// same-family color) rather than a mismatched accent:
//   Process ~ indigo-200 gradient band -> indigo-900 shadow
//   Ceremony worksection bg #cfcad6 (muted lavender) -> indigo-900 shadow
//   Why-choose-us sits directly on the page's own gradient at its pale
//     peach peak (no backdrop band, like Process) -> orange-900 shadow
//   Reception worksection bg #f0cab6 (dusty rose-peach) -> rose-900 shadow
//   Testimonials sits directly on the page's own gradient (no backdrop
//     band, like Process) right where it settles into its rose-200 tail
//     -> same rose-900 shadow family as Reception/Contact either side of it
const OVERLAY_BLEND = 'mix-blend-overlay';
const titleShadow = (rgb) => `[text-shadow:0_2px_6px_rgba(${rgb},0.45)]`;

const PROCESS_TITLE = `${BASE_TITLE} ${titleShadow('30,58,138')} ${OVERLAY_BLEND}`;
const CEREMONY_TITLE = `${BASE_TITLE} ${titleShadow('49,46,129')} ${OVERLAY_BLEND}`;
const WHY_TITLE = `${BASE_TITLE} ${titleShadow('124,45,18')} ${OVERLAY_BLEND}`;
const RECEPTION_TITLE = `${BASE_TITLE} ${titleShadow('136,19,55')} ${OVERLAY_BLEND}`;
const TESTIMONIALS_TITLE = `${BASE_TITLE} ${titleShadow('136,19,55')} ${OVERLAY_BLEND}`;
// Contact form's card is a darkened backdrop-filter band over the
// gradient's own rose-200 tail (see ContactForm's pastel variant), so it
// gets the same rose-900 shadow family as Reception's dusty rose-peach bg.
const CONTACT_TITLE = `${BASE_TITLE} ${titleShadow('136,19,55')} ${OVERLAY_BLEND}`;

// Each section's eyebrow/subtitle gets a color matched to its own
// background's actual hue (not just its nearest Tailwind family name) so
// it reads as a deeper shade of that background, not an unrelated accent.
// All of them share the same -500/70 formula (500 shade, 70% opacity) so
// every eyebrow across the page reads at the same muted saturation/
// brightness instead of some being solid and others soft:
//   Process bg (indigo-200 gradient band) -> blue-500/70
//   Ceremony worksection bg #cfcad6 (hue ~265, violet) -> indigo-500/70
//     (nudged a step bluer than a strict hue match would give, on request)
//   Why-choose-us sits on the gradient's pale peach peak (hue ~35, amber-orange) -> orange-500/70
//   Reception worksection bg #f0cab6 (hue ~21, orange, not pink) -> orange-500/70
//   Testimonials sits on the gradient's own rose-200 tail (hue ~352, pink) -> rose-500/70
const PROCESS_LABEL = `text-blue-500/70 ${OVERLAY_BLEND}`;
const CEREMONY_EYEBROW = `text-indigo-500/70 ${OVERLAY_BLEND}`;
const WHY_EYEBROW = `text-orange-500/70 ${OVERLAY_BLEND}`;
const RECEPTION_EYEBROW = `text-orange-500/70 ${OVERLAY_BLEND}`;
const TESTIMONIALS_EYEBROW = `text-rose-500/70 ${OVERLAY_BLEND}`;
// Plain white, unlike the other sections' eyebrows above — all text inside
// the contact card is white; CONTACT_ACCENT (top of file) stays reserved
// for non-text accents (icons, borders, focus rings, selected-day highlight).
// No OVERLAY_BLEND here (unlike the others): mix-blend-overlay composites
// the text with whatever's behind it, so a "white" label would come out
// tinted by the card's dusty-rose backdrop instead of reading as flat white.
const CONTACT_LABEL = 'text-white';

// Each work batch stays on the page's own gradient rather than covering it
// with a flat fill (or nightlife/event's flat black) — a backdrop-filter
// just darkens and saturates whatever part of that gradient sits behind
// it, a little of each. Same treatment for both, so they still read as
// distinct bands purely because the gradient itself differs there.
const WORK_SECTION_BG = 'bg-transparent backdrop-brightness-90 backdrop-saturate-150';

function Wedding() {
  const { t } = useTranslation();
  // Images managed in the admin; until they load (or without a backend) every
  // section shows the photos bundled with the site
  const images = usePageImages('wedding');
  const workPhotos = combineWorkPhotos(images, 'work-ceremony', 'work-reception');
  // Sections can be hidden in the admin
  const visible = useSectionVisibility('wedding');

  return (
    <div className="mx-auto bg-linear-to-b from-indigo-200 via-orange-100 to-rose-200 text-neutral-900 font-elegant">
      <Seo page="wedding" />
      {/* HOOK — the room, at its most characteristic */}
      <PortfolioHero
        image={images?.hero?.[0]}
        imageSrc={heroImg}
        imageAlt={t('portfolio.weddingHero.imageAlt', 'Bride and groom on their wedding day, photographed by Mirco Photo')}
        eyebrowPrefix={t('portfolio.weddingHero.eyebrowPrefix', 'We\'re a')}
        eyebrowAccent={t('portfolio.weddingHero.eyebrowAccent', 'wedding photography crew')}
        eyebrowClassName={NORMAL_CASE_EYEBROW}
        headline1={t('portfolio.weddingHero.headline1', 'Your day,')}
        headline2={t('portfolio.weddingHero.headline2', 'told honestly.')}
        headlineClassName={SCRIPT_HEADLINE}
        ctaButton1Label={t('portfolio.weddingHero.ctaButton1', 'Ceremony')}
        ctaButton1Href="#work-ceremony"
        ctaButton2Label={t('portfolio.weddingHero.ctaButton2', 'Reception')}
        ctaButton2Href="#work-reception"
        badgeLabel={t('portfolio.weddingHero.badge', 'Wedding')}
      />

      {/* HOW — the day, walked through beat by beat */}
      <div id="process">
        <Process titleClassName={PROCESS_TITLE} labelClassName={PROCESS_LABEL} dark={false} images={images?.process} />
      </div>

      {/* PROOF — the ceremony */}
      <div id="work-ceremony">
        <WorkSection
          prtfTitle="wedding"
          count={0}
          eyebrow={t('portfolio.work.weddingEyebrow1', 'Ceremony')}
          title={t('portfolio.work.weddingTitle1', 'Marc & Nora')}
          titleClassName={CEREMONY_TITLE}
          eyebrowClassName={CEREMONY_EYEBROW}
          photos={workPhotos}
          bgClassName={WORK_SECTION_BG}
          dark={true}
        />
      </div>

      {/* TRUST — concrete reasons to book, between the two proof-of-work batches */}
      <div id="why-us">
        <WhyChooseUs
          titleClassName={WHY_TITLE}
          labelClassName={WHY_EYEBROW}
          dark={false}
        />
      </div>

      {/* PROOF — the reception */}
      <div id="work-reception">
        <WorkSection
          prtfTitle="wedding"
          count={1}
          eyebrow={t('portfolio.work.weddingEyebrow2', 'Reception')}
          title={t('portfolio.work.weddingTitle2', 'Bart & Liesbeth')}
          titleClassName={RECEPTION_TITLE}
          eyebrowClassName={RECEPTION_EYEBROW}
          photos={workPhotos}
          bgClassName={WORK_SECTION_BG}
          dark={true}
        />
      </div>

      {/* TRUST — their own words, right before asking the reader to reach out */}
      {visible('testimonials') && (
        <div id="testimonials">
          <Testimonials
            eyebrow={t('portfolio.testimonials.weddingEyebrow', 'Reviews')}
            titleClassName={TESTIMONIALS_TITLE}
            labelClassName={TESTIMONIALS_EYEBROW}
            dark={false}
          />
        </div>
      )}

      <ContactForm
        variant="pastel"
        titleClassName={CONTACT_TITLE}
        labelClassName={CONTACT_LABEL}
        accentColor={CONTACT_ACCENT}
        submitColorClassName={CONTACT_SUBMIT_CLASSNAME}
      />
    </div>
  );
}

export default Wedding;
