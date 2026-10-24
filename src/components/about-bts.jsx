import { useTranslation } from 'react-i18next';

import SectionHeader from './general/section-header.jsx';
import { imageProps } from '../api/page-images.js';

// Behind-the-scenes photos from src/assets/about/bts/, in file name order
// (bts-1, bts-2, ...). bts-<n> uses aboutPage.btsCaption<n> / btsAlt<n> when
// those exist; a photo without them is shown without a caption.
const btsPhotos = Object.entries(
  import.meta.glob('../assets/about/bts/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }),
)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([path, url]) => ({ url, n: Number(path.match(/(\d+)\.\w+$/)?.[1]) }));

/**
 * AboutBts
 * Behind the scenes, told with photos rather than words: rounded photo
 * cards with a short caption, on the page's own background. The first
 * photo is wide; the rest fill the grid one column each.
 */
// `images`: the photos from the backend, in order; any missing one falls back
// to the bundled photo with the same number
export default function AboutBts({ images = [] }) {
  const { t, i18n } = useTranslation();
  const optional = (key) => (i18n.exists(key) ? t(key) : '');

  const photos = btsPhotos.map(({ url, n }, i) => ({
    // The first photo is two columns wide
    ...imageProps(
      images[i],
      url,
      optional(`aboutPage.btsAlt${n}`) || t('aboutPage.btsEyebrow'),
      i === 0 ? '(min-width: 768px) 66vw, 100vw' : '(min-width: 768px) 33vw, 100vw',
    ),
    caption: optional(`aboutPage.btsCaption${n}`),
  }));

  return (
    <section id="bts" className="pt-20 pb-28 md:pt-28 md:pb-36">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader label={t('aboutPage.btsEyebrow')} title={t('aboutPage.btsTitle')} />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {photos.map((photo, i) => (
            <figure
              key={photo.src}
              data-aos="fade-up"
              data-aos-delay={(i % 3) * 100}
              // First row (wide + one) is tall; the rows after it are 2/3 as tall.
              className={`group relative overflow-hidden rounded-2xl shadow-lg shadow-black/10 ${
                i < 2 ? 'h-64 md:h-80' : 'h-43 md:h-53'
              } ${i === 0 ? 'md:col-span-2' : ''}`}
            >
              <img
                src={photo.src}
                srcSet={photo.srcSet}
                sizes={photo.sizes}
                alt={photo.alt}
                loading="lazy"
                // Most photos are portrait: crop from just above center so
                // faces stay in the frame of the shorter boxes.
                className="absolute inset-0 h-full w-full object-cover object-[50%_30%] transition-transform duration-700 ease-out group-hover:scale-105"
              />

              {photo.caption ? (
                <>
                  <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-transparent" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-6 text-xs font-black uppercase tracking-[0.3em] text-white">
                    {photo.caption}
                  </figcaption>
                </>
              ) : null}
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
