import Gallery from './gallery.jsx';

/**
 * WorkSection
 * A titled masonry gallery batch (see gallery.jsx). Extracted out of
 * nightlife.jsx so wedding/event pages can reuse the same "proof" beat with
 * their own copy and image folder injected via props. `dark` switches
 * between nightlife's solid-black band (light heading) and a transparent
 * band that shows through the page's own light/pastel background (dark
 * heading) — used by the event/wedding pages. `bgClassName` overrides the
 * band's background entirely (e.g. a page-specific tint instead of plain
 * black/transparent) while `dark` still picks the matching heading color.
 */
export default function WorkSection({
  prtfTitle,
  count,
  limit = 40,
  eyebrow,
  title,
  titleClassName = '',
  eyebrowClassName = '',
  bgClassName = '',
  dark = true,
  photos,
}) {
  // When eyebrowClassName sets a color, the accent lines pick it up too via
  // currentColor instead of staying gold-bg — same mechanism as SectionHeader.
  const accentLineClassName = eyebrowClassName ? 'h-px w-8 bg-current opacity-50' : 'h-px w-8 gold-bg opacity-50';

  return (
    <div className={`px-4 pt-20 pb-20 md:pt-28 md:pb-28 ${bgClassName || (dark ? 'bg-black' : 'bg-transparent')}`}>
      {/* Eyebrow and heading slide in together from the left, as one block */}
      <div className="mb-8 px-2 sm:mb-14 sm:px-0 lg:mx-54" data-aos="fade-right" data-aos-duration="500">
        <div
          className={`inline-flex items-center gap-3 text-xs font-black uppercase tracking-[0.45em] ${eyebrowClassName || 'gold-text'}`}
        >
          <span className={accentLineClassName} />
          <p>{eyebrow}</p>
          <span className={accentLineClassName} />
        </div>
        {/* Long single words (FESTIVALFOTOGRAFIE) hyphenate on phones
            instead of running off the screen */}
        <h2
          className={`hyphens-auto wrap-break-word ${
            titleClassName
              ? `mt-4 ${dark ? 'text-white' : 'text-neutral-900'} ${titleClassName}`
              : `mt-4 text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight leading-tight ${
                dark ? 'text-white' : 'text-neutral-900'
              }`
          }`}
        >
          {title}
        </h2>
      </div>

      <Gallery prtfTitle={prtfTitle} count={count} limit={limit} altTitle={title} photos={photos} />
    </div>
  );
}
