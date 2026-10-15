import { useTranslation } from 'react-i18next';
import { Camera, Clock, MapPin, Images } from 'lucide-react';
import Section from '../general/section.jsx';
import SectionHeader from '../general/section-header.jsx';
import ContactLink from '../general/contact-link.jsx';

// The "why trust us with the day" beat - sits between the two batches of
// proof-of-work (ceremony/reception WorkSections), replacing what used to
// be the nightlife-style "book us" Services strip here. Services and the
// day's timeline are already covered elsewhere on this page (Process up
// top), so this beat isn't a pitch for what's included - it's four
// concrete, factual promises (grounded in the same facts already quoted in
// the site's contact FAQ: delivery time, packages, travel radius) meant to
// close the last bit of hesitation right as the reader is mid-gallery.
// Styled as a narrow, alternating list rather than a modern SaaS feature
// grid or (deliberately) rather than Testimonials' own 3-up grid right
// below it on the page - no card box, border, or shadow, and no repeat of
// that grid's column layout: a single centered column of full-width rows,
// icon and copy swapping sides each row, divided by horizontal hairlines
// instead of vertical ones, so the two "beat"s stay visually distinct even
// though both sit on the same gradient in the same script/pastel language.
function useWeddingReasons(t) {
  return [
    {
      Icon: Camera,
      title: t('portfolio.whyUs.wedding.r1Title', 'Real moments'),
      copy: t(
        'portfolio.whyUs.wedding.r1Copy',
        'We work in the background. You don\'t have to pose.',
      ),
    },
    {
      Icon: Clock,
      title: t('portfolio.whyUs.wedding.r2Title', 'Online gallery'),
      copy: t(
        'portfolio.whyUs.wedding.r2Copy',
        'You get the edited photos in a private online gallery.',
      ),
    },
    {
      Icon: MapPin,
      title: t('portfolio.whyUs.wedding.r3Title', 'Based in Ghent'),
      copy: t(
        'portfolio.whyUs.wedding.r3Copy',
        'We\'re based in Ghent and photograph weddings across Belgium.',
      ),
    },
    {
      Icon: Images,
      title: t('portfolio.whyUs.wedding.r4Title', 'Edited photos'),
      copy: t(
        'portfolio.whyUs.wedding.r4Copy',
        'We select and edit the best photos.',
      ),
    },
  ];
}

export default function WhyChooseUs({
  eyebrow,
  title,
  titleClassName = '',
  labelClassName = '',
  bgClassName = '',
  dark = false,
}) {
  const { t } = useTranslation();
  const reasons = useWeddingReasons(t);

  const resolvedEyebrow = eyebrow ?? t('portfolio.whyUs.eyebrow', 'Why us');
  const resolvedTitle = title ?? t('portfolio.whyUs.weddingTitle', 'How we work');

  return (
    <Section bg="" className={bgClassName} animate={false}>
      <SectionHeader
        label={resolvedEyebrow}
        title={resolvedTitle}
        dark={dark}
        titleClassName={titleClassName}
        labelClassName={labelClassName}
      />

      <div className="mx-auto max-w-3xl divide-y divide-neutral-900/10">
        {reasons.map((reason, i) => (
          <div
            key={reason.title}
            data-aos="fade-up"
            data-aos-duration="500"
            data-aos-delay={i * 100}
            className={`flex flex-col items-center gap-3 py-8 text-center first:pt-0 last:pb-0 sm:flex-row sm:gap-8 sm:text-left ${
              i % 2 === 1 ? 'sm:flex-row-reverse sm:text-right' : ''
            }`}
          >
            <reason.Icon className="shrink-0 text-orange-500/70" size={34} strokeWidth={1.25} />
            <div>
              <h3 className="font-script text-3xl leading-none text-orange-500/70">{reason.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{reason.copy}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-14 flex justify-center">
        <ContactLink
          textClassName="text-sm font-semibold normal-case tracking-wide"
          toneClassName="border-orange-500/40 text-orange-500/80 hover:border-orange-500/80 hover:text-orange-600"
        >
          {t('portfolio.weddingCta.whyUs', 'Capture your wedding')}
        </ContactLink>
      </div>
    </Section>
  );
}
