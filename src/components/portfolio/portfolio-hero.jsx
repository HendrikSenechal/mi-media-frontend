import { Link } from 'react-router-dom';
import FullImage from '../general/full-image.jsx';

/**
 * PortfolioHero
 * Full-viewport hero shared by the portfolio category pages (nightlife,
 * event, wedding, ...): huge bottom-anchored type, a small self-intro
 * eyebrow line, outlined pill CTAs, and a slow-spinning "scroll" badge —
 * bigger and more dynamic than the plain PortfolioHeader banner. All copy
 * is injected via props, so each page supplies its own translated strings
 * (see nightlife.jsx for the reference usage this was extracted from). The
 * two CTAs each jump straight to one of that page's two WorkSection batches
 * further down the same page (e.g. "Event photography" / "Corporate
 * photography"), rather than a generic "see the work" link.
 */

// ScrollBadge's position, in plain pixel coordinates measured from the
// hero's top-right corner — independent of the surrounding flex/grid
// structure and not snapped to Tailwind's spacing scale. Edit these four
// numbers to move it; the "Md" pair takes over at the md breakpoint (top-24
// clears the fixed nav bar's 64px height with room to spare, so keep some
// margin above that if you raise it).
const BADGE_TOP = 96;
const BADGE_RIGHT = 24;
const BADGE_TOP_MD = 100;
const BADGE_RIGHT_MD = 150;

// `image`: the hero photo from the backend ({ src, srcSet, alt }); `imageSrc`
// and `imageAlt` are the bundled photo and its text, used until it loads
export default function PortfolioHero({
  image,
  imageSrc,
  imageAlt = '',
  eyebrowPrefix,
  eyebrowAccent,
  eyebrowClassName = '',
  headline1,
  headline2,
  // Optional: when set, only this word is gold and headline2 follows it in white.
  headline2Accent,
  headlineClassName = '',
  ctaButton1Label,
  ctaButton1Href,
  ctaButton2Label,
  ctaButton2Href,
  badgeLabel,
  badgeRepeats,
}) {
  return (
    <div
      // The navbar keeps its white logo while this dark hero is behind it.
      data-nav-hero
      className="relative flex h-screen min-h-160 w-full flex-col justify-end overflow-hidden pb-24 sm:pb-28 md:pb-36"
    >
      {/* The largest thing on screen: load it first */}
      <FullImage
        image={image}
        fallbackSrc={imageSrc}
        alt={imageAlt}
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-linear-to-t from-black via-black/40 to-transparent" />

      <ScrollBadge
        label={badgeLabel}
        repeats={badgeRepeats}
        top={BADGE_TOP}
        right={BADGE_RIGHT}
        topMd={BADGE_TOP_MD}
        rightMd={BADGE_RIGHT_MD}
      />

      <div className="relative z-10 mb-6 mx-auto w-full max-w-7xl pl-4 pr-6 md:pl-6 md:pr-10">
        <p
          className={
            eyebrowClassName
              ? `hero-reveal text-white/70 ${eyebrowClassName}`
              : 'hero-reveal text-sm font-semibold uppercase tracking-widest text-white/70 md:text-base'
          }
        >
          {eyebrowPrefix}{' '}
          <span className="gold-text">{eyebrowAccent}</span>
        </p>

        <h1
          className={
            headlineClassName
              ? `hero-reveal mt-3 text-white ${headlineClassName}`
              : 'hero-reveal mt-3 text-5xl font-black uppercase leading-[0.9] tracking-tight text-white sm:text-6xl md:text-7xl lg:text-8xl'
          }
          style={{ animationDelay: '100ms' }}
        >
          {headline1}
          <br />
          {headline2Accent ? (
            <>
              <span className="gold-text">{headline2Accent}</span> {headline2}
            </>
          ) : (
            <span className="gold-text">{headline2}</span>
          )}
        </h1>

        <div
          className="hero-reveal mt-8 flex flex-wrap items-center gap-4 md:mt-10"
          style={{ animationDelay: '200ms' }}
        >
          <Link
            to={ctaButton1Href}
            className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold uppercase tracking-wide text-white transition duration-300 hover:border-white hover:bg-white/10"
          >
            {ctaButton1Label}
          </Link>
          <Link
            to={ctaButton2Href}
            className="rounded-full border border-white/40 px-6 py-3 text-sm font-bold uppercase tracking-wide text-white transition duration-300 hover:border-white hover:bg-white/10"
          >
            {ctaButton2Label}
          </Link>
        </div>
      </div>
    </div>
  );
}

// Circumference of the r=34 circular text path below - the spinning label is
// stretched/compressed (via textLength/lengthAdjust) to exactly this length so
// it always wraps the ring seamlessly with no gap or overlapping repeat.
const BADGE_PATH_CIRCUMFERENCE = 2 * Math.PI * 34;

// Rough average glyph advance for this bold font at fontSize 18, used only to
// pick how many times a short label (e.g. "Wedding") should repeat around the
// ring so textLength only has to nudge the spacing slightly rather than
// stretch a single word across the whole circle. Long labels (e.g. "Event &
// Corporate") naturally resolve to a single repeat instead of overflowing.
const BADGE_CHAR_WIDTH = 18 * 0.62;

function ScrollBadge({ label, repeats: repeatsOverride, top, right, topMd, rightMd }) {
  // Non-breaking spaces: SVG text strips a plain trailing space, which left
  // the last "•" butting straight into the first word where the ring wraps.
  const unit = `${label}\u00A0•\u00A0`;
  const estUnitLength = unit.length * BADGE_CHAR_WIDTH;
  // `repeats` can be forced per page; otherwise estimate how many fit.
  const repeats = repeatsOverride
    ?? Math.min(4, Math.max(1, Math.round(BADGE_PATH_CIRCUMFERENCE / estUnitLength)));
  const loop = unit.repeat(repeats);

  return (
    <div
      className="hero-reveal absolute z-10 hidden h-32 w-32 items-center justify-center top-(--badge-top) right-(--badge-right) sm:flex md:h-36 md:w-36 md:top-(--badge-top-md) md:right-(--badge-right-md)"
      style={{
        '--badge-top': `${top}px`,
        '--badge-right': `${right}px`,
        '--badge-top-md': `${topMd}px`,
        '--badge-right-md': `${rightMd}px`,
        animationDelay: '300ms',
      }}
    >
      <span className="absolute inset-0 rounded-full bg-radial from-black/60 via-black/25 to-black/0 backdrop-blur-sm" />

      {/* A few faint concentric rings, just enough to read as vinyl grooves
          under the spinning text rather than a plain badge ring. */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full text-white" aria-hidden="true">
        <circle cx="50" cy="50" r="29" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="0.5" />
        <circle cx="50" cy="50" r="24" fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="0.5" />
        <circle cx="50" cy="50" r="19" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="0.5" />
      </svg>

      <svg
        viewBox="0 0 100 100"
        className="h-full w-full animate-spin text-white [animation-duration:9s]"
        aria-hidden="true"
      >
        <defs>
          <path id="scroll-badge-circle" d="M 50,50 m -34,0 a 34,34 0 1,1 68,0 a 34,34 0 1,1 -68,0" />
        </defs>
        <text
          fill="currentColor"
          fontSize="18"
          fontWeight="700"
          textLength={BADGE_PATH_CIRCUMFERENCE}
          lengthAdjust="spacingAndGlyphs"
        >
          <textPath href="#scroll-badge-circle" startOffset="0%">
            {loop}
          </textPath>
        </text>
      </svg>

      {/* Center label, like a vinyl's spindle - a small dark disk with the
          existing gold dot as the spindle hole, sitting still while
          everything else spins around it. */}
      <span className="pointer-events-none absolute h-8 w-8 rounded-full bg-black/30 md:h-9 md:w-9" />
      <span className="pointer-events-none absolute h-3 w-3 rounded-full gold-bg shadow-[0_0_12px_2px_rgba(90,123,240,0.6)]" />
    </div>
  );
}
