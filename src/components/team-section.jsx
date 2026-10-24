import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Swiper, SwiperSlide } from 'swiper/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import 'swiper/css';

import EditorialHeader from './general/editorial-header.jsx';
import { imageProps } from '../api/page-images.js';
import { usePageList } from '../api/page-lists.js';

// Team photos by member key (src/assets/about/crew/presspic-<key>.jpg). Globbed instead
// of imported so a missing photo shows a placeholder rather than breaking
// the build; dropping the file in later fills it in.
const photos = import.meta.glob('../assets/about/crew/presspic-*.jpg', { eager: true, query: '?url', import: 'default' });
const photoFor = (key) => photos[`../assets/about/crew/presspic-${key}.jpg`];

const arrowClass =
  'flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-neutral-400 text-neutral-900 transition-colors hover:border-gold-200 hover:bg-gold-200 hover:text-white';

/**
 * TeamSection
 * The crew as an endless slider of rounded portrait cards, name and role
 * underneath. The slider runs the full width of the screen, one card gap
 * from the left edge; round arrows below it page through.
 */
// Swiper's loop needs more slides than fit on screen
const MIN_SLIDES = 10;

// `images`: the team photos from the backend, by slot. The members are a
// list managed in the admin (api/page-lists.js), each with its own photo
// slot; the original members fall back to their bundled photo.
export default function TeamSection({ images = [] }) {
  const { t } = useTranslation();
  const [swiper, setSwiper] = useState(null);

  const members = usePageList('about', 'team').map((m) => ({
    ...m,
    image: m.photo ? images[m.photo - 1] : undefined,
    fallback: photoFor(m.id),
  }));

  // The crew repeated until there are enough slides for the loop; the
  // copies are hidden from screen readers.
  const slides = members.length
    ? Array.from({ length: Math.max(2, Math.ceil(MIN_SLIDES / members.length)) }, () => members).flat()
    : [];

  return (
    <section id="team" className="overflow-x-clip bg-[#ededed] text-neutral-900 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <EditorialHeader eyebrow={t('team.eyebrow')} title={t('team.title')} className="mb-4" />
        <p className="mb-14 max-w-xl text-lg leading-relaxed text-neutral-600" data-aos="fade-up">
          {t('team.subtitle')}
        </p>

        <Swiper
          onSwiper={setSwiper}
          loop
          grabCursor
          slidesPerView={1.25}
          spaceBetween={14}
          breakpoints={{
            480: { slidesPerView: 1.8, spaceBetween: 16 },
            768: { slidesPerView: 2.5, spaceBetween: 20 },
            1024: { slidesPerView: 3.6, spaceBetween: 24 },
            1440: { slidesPerView: 4.6, spaceBetween: 24 },
          }}
          // The full width of the screen; cards run off the right edge. The
          // left padding equals spaceBetween at each breakpoint, so the first
          // card is as far from the edge as the cards are from each other
          // (also after sliding, unlike Swiper's slidesOffsetBefore in loop mode)
          className="pl-[14px]! min-[480px]:pl-4! md:pl-5! lg:pl-6!"
          style={{ marginLeft: 'calc(50% - 50vw)', marginRight: 'calc(50% - 50vw)' }}
          aria-label={t('team.membersLabel', 'Team members')}
        >
          {slides.map((member, i) => (
            <SwiperSlide key={i} className="h-auto" aria-hidden={i >= members.length || undefined}>
              <figure className="group">
                <div className="relative aspect-4/5 w-full overflow-hidden rounded-2xl bg-neutral-300">
                  {member.image || member.fallback ? (
                    <img
                      {...imageProps(member.image, member.fallback, member.name, '(min-width: 1440px) 22vw, (min-width: 1024px) 28vw, (min-width: 768px) 40vw, 80vw')}
                      draggable="false"
                      className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  ) : (
                    // No photo yet: initial on a plain card.
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center text-8xl font-black uppercase text-white/60"
                    >
                      {member.name.charAt(0)}
                    </span>
                  )}
                </div>

                <figcaption className="mt-4">
                  <p className="font-black uppercase tracking-tight text-neutral-900">{member.name}</p>
                  <p className="mt-1 text-xs font-black uppercase tracking-[0.2em] gold-text">{member.role}</p>
                </figcaption>
              </figure>
            </SwiperSlide>
          ))}
        </Swiper>

        <div className="mt-8 flex gap-3">
          <button type="button" onClick={() => swiper?.slidePrev()} className={arrowClass} aria-label={t('team.previous')}>
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>
          <button type="button" onClick={() => swiper?.slideNext()} className={arrowClass} aria-label={t('team.next')}>
            <ArrowRight className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
