import { useTranslation } from 'react-i18next';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';

import EditorialHeader from './general/editorial-header.jsx';

// Team photos by member key (src/assets/about/crew/presspic-<key>.jpg). Globbed instead
// of imported so a missing photo shows a placeholder rather than breaking
// the build; dropping the file in later fills it in.
const photos = import.meta.glob('../assets/about/crew/presspic-*.jpg', { eager: true, query: '?url', import: 'default' });
const photoFor = (key) => photos[`../assets/about/crew/presspic-${key}.jpg`];

export default function TeamSection() {
  const { t } = useTranslation();

  const members = [
    { key: 'mirco', name: t('home.about.title'), role: t('team.mircoRole') },
    { key: 'hendrik', name: 'Hendrik Senechal', role: t('team.hendrikRole') },
    { key: 'matteo', name: 'Matteo Ferrante', role: t('team.matteoRole') },
  ].map((m) => ({ ...m, image: photoFor(m.key) }));

  return (
    <section className="bg-[#ededed] text-neutral-900 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <EditorialHeader eyebrow={t('team.eyebrow')} title={t('team.title')} className="mb-4" />
        <p className="mb-14 max-w-xl text-lg leading-relaxed text-neutral-600" data-aos="fade-up">
          {t('team.subtitle')}
        </p>

        <Swiper
          modules={[Pagination]}
          slidesPerView={1.7}
          spaceBetween={14}
          rewind
          pagination={{ clickable: true }}
          breakpoints={{
            480: { slidesPerView: 2, spaceBetween: 16 },
            640: { slidesPerView: 2.4, spaceBetween: 18 },
            900: { slidesPerView: 3, spaceBetween: 24 },
          }}
          className="pb-14!"
          aria-label={t('team.membersLabel', 'Team members')}
        >
          {members.map((member) => (
            <SwiperSlide key={member.key} className="h-auto">
              <figure className="group">
                <div className="relative aspect-3/4 w-full overflow-hidden rounded-sm bg-neutral-300 shadow-lg">
                  {member.image ? (
                    <img
                      src={member.image}
                      alt={member.name}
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
      </div>
    </section>
  );
}
