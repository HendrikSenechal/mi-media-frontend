import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import SectionHeader from '../general/section-header.jsx';
import ContactLink from '../general/contact-link.jsx';
import crowdImg from '../../assets/prtf-night/services/dj-trio-crowd.jpg';
import portraitImg from '../../assets/prtf-night/services/dj-portrait.jpg';
import promoImg from '../../assets/prtf-night/services/candid-promo.jpg';
import photoboothImg from '../../assets/prtf-night/services/photobooth.jpg';
import { imageProps } from '../../api/page-images.js';

function useNightlifeServices(t) {
  return [
    {
      title: t('portfolio.services.s1Title', 'Event coverage'),
      copy: t(
        'portfolio.services.s1Copy',
        'Photos of your event, club night or festival, from the crowd to the artists.',
      ),
      image: crowdImg,
    },
    {
      title: t('portfolio.services.s4Title', 'Artist portraits'),
      copy: t(
        'portfolio.services.s4Copy',
        'Portraits of artists and DJs on location, for Instagram and booking pages.',
      ),
      image: portraitImg,
    },
    {
      title: t('portfolio.services.s2Title', 'Promotional content'),
      copy: t(
        'portfolio.services.s2Copy',
        'Photos and short videos for social media and marketing.',
      ),
      image: promoImg,
    },
    {
      title: t('portfolio.services.s3Title', 'Photobooth'),
      copy: t(
        'portfolio.services.s3Copy',
        'A photobooth at your event gets guests to break the ice, have fun together and share their photos.',
      ),
      image: photoboothImg,
    },
  ];
}

/**
 * NightlifeServices
 * The "what you can book" beat on the nightlife page. Sits after proof-of-work (the portfolio
 * grid) so the reader already trusts the eye before being pitched.
 *
 * Signature element: lens irises sitting side by side at a fixed height.
 * At rest each is a narrow closed aperture with its number engraved in
 * the corner like a lens marking ("1.", "2.", ...), a ring of blades, and
 * a title running
 * vertically. Hovering (or focusing) one opens its iris (the blade ring
 * retracts with a quarter-turn, the image un-clips into full colour) and
 * pulls width away from its neighbours - the row's total width and height
 * never change, only how that width is distributed - so the card genuinely
 * grows into the room the others give up, rather than just scaling in
 * place. Moving off the card (or off all of them) closes/switches it.
 *
 * Below sm the same idea runs vertically: the cards stack in a column of
 * fixed height and the open card takes height from the others, whose
 * titles then run horizontally. Touch has no hover, so there (and for any
 * non-mouse pointer) a tap opens a card and tapping it again closes it.
 */
// `images`: the 4 service photos from the backend, in card order; falls
// back to the bundled photos
// `images`: the 4 service photos from the backend, in card order; falls
// back to the bundled photos
export default function NightlifeServices({ images = [] }) {
  const { t } = useTranslation();
  const services = useNightlifeServices(t).map((s, i) => ({
    ...s,
    photo: imageProps(images[i], s.image, s.title, '(min-width: 640px) 50vw, 100vw'),
  }));

  return (
    <section className="text-white relative overflow-hidden pt-20 pb-20 md:pt-28 md:pb-28">
      <div
        aria-hidden="true"
        data-aos="fade"
        data-aos-duration="1200"
        className="pointer-events-none absolute right-[5%] top-[160%] h-136 w-136 rounded-full opacity-25 blur-[110px] z-0"
        style={{ background: 'radial-gradient(circle, #5A7BF0 0%, transparent 30%)' }}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Title row - asymmetric, no shared centered header */}
        <SectionHeader
          title={t('portfolio.services.title', 'What do we offer?')}
          label={t('portfolio.services.eyebrow', 'Services')}
          dark
        />

        {/* Cards and CTA fade in together */}
        <div data-aos="fade-up" data-aos-duration="500">
          <ServiceIris services={services} />

          <div className="mt-10 flex justify-center">
            <ContactLink>
              {t('portfolio.nightlifeCta.services', 'Get a quote')}
            </ContactLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * ServiceIris
 * The iris card strip: a row of cards on sm+ (hover opens one), a column of
 * fixed height below sm (a tap opens one, tapping it again closes it).
 * `services`: [{ title, copy, photo }].
 */
function ServiceIris({ services }) {
  const [activeIndex, setActiveIndex] = useState(null);

  // Pointer type of the last press, so a mouse click doesn't toggle off the
  // card its hover just opened (touch also fires emulated mouse events).
  const lastPointer = useRef('mouse');

  const handleEnter = (index) => {
    setActiveIndex(index);
  };

  const handleLeave = (index) => {
    setActiveIndex((current) => (current === index ? null : current));
  };

  const handleTap = (index) => {
    if (lastPointer.current === 'mouse') return;
    setActiveIndex((current) => (current === index ? null : index));
  };

  return (
    <>
      {/*
        Scoped layout CSS only - the row's own width never changes,
        only how flex-grow distributes it. flex-grow is driven by
        React state (activeIndex), set on hover/focus rather than
        a CSS :hover pseudo-class, so the same state also drives the
        image, blade ring, and text-block transitions below.
        Timing stays slow so the redistribution reads as one
        deliberate move.
      */}
      <style>{`
        .services-strip {
          display: flex;
          flex-direction: column;
          gap: 2px;
          height: 560px;
        }
        @media (min-width: 640px) {
          .services-strip {
            flex-direction: row;
            height: 420px;
          }
        }
        .services-strip .service-card {
          position: relative;
          min-height: 56px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: #000;
          transition: flex-grow 1s cubic-bezier(0.16, 1, 0.3, 1);
        }
        @media (min-width: 640px) {
          .services-strip .service-card {
            min-height: 0;
            min-width: 64px;
          }
        }
      `}</style>

      <div
        className="services-strip"
      >
        {services.map((s, index) => {
          const isActive = activeIndex === index;

          return (
            <div
              key={s.title}
              className="service-card rounded-2xl"
              style={{
                flexGrow: activeIndex === null ? 1 : isActive ? 4 : 0.5,
              }}
              tabIndex={0}
              role="button"
              aria-label={s.title}
              aria-expanded={isActive}
              onPointerDown={(e) => {
                lastPointer.current = e.pointerType;
              }}
              onPointerEnter={(e) => e.pointerType === 'mouse' && handleEnter(index)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && handleLeave(index)}
              onClick={() => handleTap(index)}
              // Keyboard focus only - a tap also focuses the card, which
              // would open it just before the tap's click toggles it shut.
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && handleEnter(index)}
              onBlur={() => handleLeave(index)}
            >
              {/* Image, stopped down at rest - opens only for the active card.
                  Fills the card edge to edge at any width or height. */}
              <img
                {...s.photo}
                className={`absolute inset-0 h-full w-full object-cover object-center
                transition-[clip-path,filter] duration-1000 ease-in-out
                ${isActive ? 'grayscale-0 brightness-100 saturate-100' : 'grayscale brightness-[0.45] saturate-50'}`}
              />

              {/* Card number - an engraved lens marking */}
              <span className="absolute top-3 left-3 z-20 font-mono text-sm tracking-widest gold-text">
                {index + 1}.
              </span>

              {/* "Open me" hint on closed cards: the plusses light up one
                  after the other (1.5 s apart), then rest 3 s before the
                  next wave. */}
              <span
                aria-hidden="true"
                className={`absolute top-2.5 right-2.5 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-white/30 text-white/70 transition-opacity duration-500
                ${isActive ? 'opacity-0' : 'animate-plus-turn'}`}
                style={{ animationDuration: `${services.length * 1.5 + 3}s`, animationDelay: `${index * 1.5}s` }}
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>

              {/* Blade ring - retracts and turns as the iris opens */}
              <div
                className={`pointer-events-none hidden sm:flex absolute inset-0 z-10 items-center justify-center transition-all duration-1500 ease-in-out
                ${isActive ? 'rotate-45 opacity-0' : 'opacity-100'}`}
              >
                <div className="relative h-25 w-25 rounded-full border border-white/50">
                  {Array.from({ length: 8 }).map((_, tick) => (
                    <span
                      key={tick}
                      className="absolute left-1/2 top-1/2 h-2.5 w-px bg-white/65"
                      style={{
                        transform: `rotate(${tick * 45}deg) translateY(-3rem)`,
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Collapsed: title - horizontal in the mobile column, vertical in the sm+ row */}
              <div
                className={`service-collapsed flex absolute inset-0 items-center justify-center transition-opacity duration-500
                ${isActive ? 'opacity-0' : 'opacity-100'}`}
              >
                <h3 className="text-lg font-black uppercase tracking-tight whitespace-nowrap sm:[writing-mode:vertical-rl] sm:rotate-180">
                  {s.title}
                </h3>
              </div>

              {/* Expanded: title, copy, and gradient backdrop - revealed as the card widens */}
              <div
                className={`absolute inset-x-0 bottom-0 z-20 h-2/3 bg-linear-to-t from-black via-black/60 to-transparent transition-opacity duration-1000 ease-in-out
                ${isActive ? 'opacity-100' : 'opacity-0'}`}
              />

              {/* Expanded: title, copy - fades in fast, after a short delay so it doesn't lead the width change */}
              <div
                className={`absolute inset-x-0 bottom-0 z-20 p-4 sm:p-5 transition-opacity duration-500
                ${isActive ? 'opacity-100 delay-200' : 'opacity-0'}`}
              >
                {/*
                  Fixed width, independent of the card's own (animating)
                  width. Without this the text column reflows line by
                  line as flex-grow shrinks the card back down, which
                  reads as the copy "shredding" on the way out. With a
                  fixed width, the card's overflow-hidden just clips the
                  block cleanly while it fades - no reflow mid-fade.
                */}
                <div className="sm:w-100">
                  <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight gold-text">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-md sm:text-lg text-white/70 leading-relaxed">
                    {s.copy}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
