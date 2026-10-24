import { useTranslation } from 'react-i18next';
import portraitPhoto from '../assets/about/crew/presspic-hendrik.jpg';
import { imageProps } from '../api/page-images.js';

/**
 * AboutHendrik
 * A smaller second introduction after Mirco's: Hendrik, the second shooter,
 * and in the text why a second photographer helps. Same white band,
 * gold-rule eyebrow and uppercase heading as the section above, but a
 * compact portrait on the left, so the two don't read as twins.
 */
// `portrait`: the photo from the backend; falls back to the bundled one
export default function AboutHendrik({ portrait }) {
  const { t } = useTranslation();

  return (
    <section id="hendrik" className="bg-white text-neutral-900 pb-20 md:pb-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-10 border-t border-neutral-200 pt-16 md:grid-cols-12 md:gap-12 md:pt-20">
          <div className="md:col-span-4" data-aos="fade-right" data-aos-duration="800">
            <div className="mx-auto aspect-4/5 w-[70%] max-w-xs overflow-hidden rounded-sm shadow-lg md:w-full">
              <img
                {...imageProps(portrait, portraitPhoto, 'Hendrik Senechal', '(min-width: 768px) 30vw, 70vw')}
                loading="lazy"
                // The landscape press photo: keep Hendrik, left of centre, in frame
                className="h-full w-full object-cover object-[46%_30%]"
              />
            </div>
          </div>

          <div className="md:col-span-8" data-aos="fade-up">
            <div className="mb-5 inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.35em]">
              <span className="h-px w-10 gold-bg" />
              <p className="gold-text">{t('aboutPage.hendrik.eyebrow')}</p>
            </div>
            <h2 className="text-3xl md:text-4xl font-black uppercase leading-[1.05] tracking-tight">{t('aboutPage.hendrik.title', 'Hendrik Senechal')}</h2>

            <div className="mt-5 max-w-2xl space-y-4 leading-relaxed text-neutral-600">
              <p>{t('aboutPage.hendrik.body1')}</p>
              <p>{t('aboutPage.hendrik.body2')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
