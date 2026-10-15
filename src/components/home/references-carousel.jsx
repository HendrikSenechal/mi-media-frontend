import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay } from 'swiper/modules';
import { allClients } from '../../api/clients.js';
import LogoMark from '../general/logo-mark.jsx';
import 'swiper/css';

export default function ReferencesCarousel() {
  const { t } = useTranslation();
  const swiperRef = useRef(null);

  return (
    <div>
      <p className="mb-8 text-center text-sm font-bold uppercase tracking-widest text-white">
        {t('footer.referencesTitle')}
      </p>

      {/* Each slide is as wide as its logo (slidesPerView 'auto'); logos are
          sized by aspect ratio via LogoMark. Slide widths are only known once
          a logo has loaded and been sized, so each one re-measures the carousel. The
          vertical padding leaves room for the hover zoom, which the
          carousel's overflow would otherwise clip. */}
      <Swiper
        modules={[Autoplay]}
        onSwiper={(swiper) => (swiperRef.current = swiper)}
        loop
        freeMode
        grabCursor
        autoplay={{
          delay: 0,
          disableOnInteraction: false,
        }}
        speed={8000} // controls smoothness
        slidesPerView="auto"
        spaceBetween={72}
        className="!py-3 [--logo:2.5rem] md:[--logo:3rem]"
      >
        {allClients.map((card) => (
          <SwiperSlide key={card.name} className="!flex !w-auto !h-20 items-center">
            <a
              href={card.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={card.name}
              title={card.name}
              className="flex items-center opacity-60 transition duration-300 hover:scale-110 hover:opacity-100"
            >
              <LogoMark src={card.img} alt={card.name} loading="eager" onSized={() => swiperRef.current?.update()} />
            </a>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
