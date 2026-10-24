import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import SectionHeader from '../general/section-header.jsx';
import { getTestimonials, STAR_SLOTS } from '../../api/testimonials.js';
import ContactLink from '../general/contact-link.jsx';

// The "why trust us" beat - real couples' own words, placed after both
// batches of proof-of-work (WorkSection) and right before the contact form,
// so a reader who's convinced by the photos gets one more push - someone
// else's word for it - right where they're deciding whether to reach out.
// Styled like Process's steps rather than a card grid (and a world away
// from the dark film-strip treatment the home page's TestimonialCarousel
// uses) - no box, border, or shadow, just an oversized script quote mark
// and a cursive couple name sitting straight on the page's own gradient,
// columns separated by a single hairline instead of three boxes.
export default function Testimonials({
  eyebrow,
  title,
  titleClassName = '',
  labelClassName = '',
  bgClassName = '',
  dark = false,
}) {
  const { t } = useTranslation();
  const testimonials = getTestimonials(t);

  const resolvedEyebrow = eyebrow ?? t('portfolio.testimonials.eyebrow', 'Reviews');
  const resolvedTitle = title ?? t('portfolio.testimonials.weddingTitle', 'What couples say');

  return (
    <div className={`px-4 pt-20 pb-20 md:pt-28 md:pb-28 ${bgClassName}`}>
      <SectionHeader
        label={resolvedEyebrow}
        title={resolvedTitle}
        dark={dark}
        titleClassName={titleClassName}
        labelClassName={labelClassName}
      />

      <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-14 text-center sm:grid-cols-3 sm:divide-x sm:divide-neutral-900/10 sm:text-left">
        {testimonials.map((item, i) => (
          <figure
            key={item.name}
            data-aos="fade-up"
            data-aos-duration="500"
            data-aos-delay={i * 100}
            className="sm:px-8 sm:first:pl-0"
          >
            <span aria-hidden="true" className="block font-script text-6xl leading-none text-rose-400/50">
              &ldquo;
            </span>

            <div className="-mt-3 mb-3 flex justify-center gap-1 sm:justify-start" aria-label={t('common.starsOutOfFive', { count: item.stars, defaultValue: '{{count}} out of 5 stars' })}>
              {STAR_SLOTS.map((s) => (
                // The review's own count filled, the rest of the five faded
                <Star key={s} className={`h-3.5 w-3.5 ${s < item.stars ? 'fill-current text-amber-400' : 'text-amber-400 opacity-30'}`} aria-hidden="true" />
              ))}
            </div>

            <blockquote className="italic leading-relaxed text-neutral-700">{item.quote}</blockquote>

            <figcaption className="mt-5">
              <p className="font-script text-2xl leading-none text-rose-500/70">{item.name}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
                {item.detail}
              </p>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-14 flex justify-center">
        <ContactLink
          textClassName="text-sm font-semibold normal-case tracking-wide"
          toneClassName="border-rose-500/40 text-rose-500/80 hover:border-rose-500/80 hover:text-rose-600"
        >
          {t('portfolio.weddingCta.testimonials', 'Your story next?')}
        </ContactLink>
      </div>
    </div>
  );
}
