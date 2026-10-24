import { useTranslation } from 'react-i18next';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination } from 'swiper/modules';
import { Star } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/pagination';

import EditorialHeader from './general/editorial-header.jsx';
import ContactLink from './general/contact-link.jsx';
import { getTestimonials, STAR_SLOTS } from '../api/testimonials.js';

/**
 * TestimonialCarousel
 * Client quotes as a swipeable row of plain white cards on the corporate
 * page's grey band. Auto-advances, pausing while hovered.
 */
export default function TestimonialCarousel() {
  const { t } = useTranslation();
  const testimonials = getTestimonials(t, 'about');

  return (
    <section id="reviews" className="bg-[#ededed] text-neutral-900 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <EditorialHeader
          eyebrow={t('portfolio.testimonials.eyebrow', 'Reviews')}
          title={t('aboutPage.testimonialsTitle', 'What clients say')}
        />

        <Swiper
          modules={[Autoplay, Pagination]}
          slidesPerView={1.1}
          spaceBetween={16}
          rewind
          autoplay={{ delay: 6000, pauseOnMouseEnter: true, disableOnInteraction: false }}
          pagination={{ clickable: true }}
          breakpoints={{
            640: { slidesPerView: 1.6, spaceBetween: 20 },
            900: { slidesPerView: 2, spaceBetween: 24 },
            1200: { slidesPerView: 3, spaceBetween: 24 },
          }}
          className="pb-14!"
          data-aos="fade-up"
        >
          {testimonials.map((item) => (
            <SwiperSlide key={item.name} className="h-auto!">
              <figure className="flex h-full flex-col rounded-sm bg-white p-8 shadow-sm">
                <span aria-hidden="true" className="block text-6xl font-black leading-none gold-text">
                  &ldquo;
                </span>

                <div className="mt-1 mb-4 flex gap-1" aria-label={t('common.starsOutOfFive', { count: item.stars, defaultValue: '{{count}} out of 5 stars' })}>
                  {STAR_SLOTS.map((s) => (
                    // The review's own count filled, the rest of the five faded
                    <Star key={s} className={`h-3.5 w-3.5 ${s < item.stars ? 'fill-current text-gold-200' : 'text-gold-200 opacity-30'}`} aria-hidden="true" />
                  ))}
                </div>

                <blockquote className="flex-1 leading-relaxed text-neutral-700">{item.quote}</blockquote>

                <figcaption className="mt-6 border-t border-neutral-200 pt-4">
                  <p className="font-black uppercase tracking-tight">{item.name}</p>
                  <p className="mt-1 text-xs font-black uppercase tracking-[0.2em] text-neutral-500">{item.detail}</p>
                </figcaption>
              </figure>
            </SwiperSlide>
          ))}
        </Swiper>

        <ContactLink light>
          {t('aboutPage.cta.testimonials', 'Your story next?')}
        </ContactLink>
      </div>
    </section>
  );
}
