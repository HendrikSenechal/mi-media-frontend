import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ChevronDown } from 'lucide-react';

import Footer from '../footer.jsx';

import nightlifeImg from '../../assets/landing/nightlife.jpg';
import eventImg from '../../assets/landing/event.jpg';
// NOTE: still the placeholder sport/cycling photo until a real wedding photo is supplied.
import weddingImg from '../../assets/landing/wedding.jpg';
import aboutImg from '../../assets/landing/about.jpg';
import contactImg from '../../assets/landing/contact.jpg';
import FullImage from '../general/full-image.jsx';

/**
 * Landing
 * 2 columns x 4 rows on desktop:
 *
 *   event     │ about
 *   wedding   │ about
 *   nightlife │ about
 *   contact   │ about
 *
 * Event/wedding/nightlife/contact stack as horizontal bands in the wide
 * left column; about is the one full-height vertical stripe on the right,
 * linking to the #about anchor further down this same page (see
 * about-section.jsx / scroll-to-top.jsx, which scrolls SimpleBar's
 * container to it since this app doesn't use native window scrolling).
 * Photo placement is fixed per slot: the 4th band is the contact band and
 * the right stripe links to the about section. Hovering a band
 * grows its row (shrinking the other three); hovering the right stripe
 * grows its column (shrinking the left column). Lifts the hovered tile,
 * dims its neighbours, and reveals a short description + CTA.
 *
 * Below md, the grid is swapped for a full-screen, one-tile-per-viewport
 * reels/shorts-style scroller instead of stacking the same tiles as plain
 * rows: swipe (or scroll) vertically through the same five tiles with
 * scroll-snap doing the paging, a bouncing chevron hinting the page is
 * scrollable until the visitor moves past the first tile, and a dot rail
 * on the right edge tracking + jumping to the current tile. The site
 * footer is folded in as the reel's final, taller "slide" (its own dot,
 * reachable by scrolling past the last tile) instead of sitting below the
 * reel as ordinary page content — see MobileLanding — so Layout's own
 * <Footer/> is hidden on mobile specifically for this page (main.jsx)
 * to avoid rendering it twice.
 */
const TILES = [
  {
    key: 'event',
    number: 1,
    to: '/foto/event',
    image: eventImg,
    titleKey: 'landing.tiles.event.title',
    descKey: 'landing.tiles.event.description',
    ctaKey: 'landing.tiles.event.cta',
    area: 'md:col-start-1 md:row-start-1',
    axis: 'row',
    index: 0,
  },
  {
    key: 'wedding',
    number: 2,
    to: '/foto/wedding',
    image: weddingImg,
    titleKey: 'landing.tiles.wedding.title',
    descKey: 'landing.tiles.wedding.description',
    ctaKey: 'landing.tiles.wedding.cta',
    area: 'md:col-start-1 md:row-start-2',
    axis: 'row',
    index: 1,
  },
  {
    key: 'nightlife',
    number: 3,
    to: '/foto/nightlife',
    image: nightlifeImg,
    titleKey: 'landing.tiles.nightlife.title',
    descKey: 'landing.tiles.nightlife.description',
    ctaKey: 'landing.tiles.nightlife.cta',
    area: 'md:col-start-1 md:row-start-3',
    axis: 'row',
    index: 2,
  },
  {
    key: 'contact',
    number: 4,
    to: '/contact',
    image: contactImg,
    titleKey: 'landing.tiles.contact.title',
    descKey: 'landing.tiles.contact.description',
    ctaKey: 'landing.tiles.contact.cta',
    area: 'md:col-start-1 md:row-start-4',
    axis: 'row',
    index: 3,
  },
  {
    key: 'about',
    number: 5,
    to: '/about',
    image: aboutImg,
    titleKey: 'landing.tiles.about.title',
    descKey: 'landing.tiles.about.description',
    ctaKey: 'landing.tiles.about.cta',
    area: 'md:col-start-2 md:row-start-1 md:row-span-4',
    axis: 'col',
    index: 1,
  },
];

// Base track sizes: the left (band) column is wider than the vertical
// contact stripe; rows are even since all four bands are equally
// important. Whichever track is hovered gets multiplied by GROW — wrapped
// in minmax(0, …) so the others can actually shrink below their content's
// natural min size instead of forcing the whole grid to grow past the
// viewport (the classic CSS grid "blowout").
const GROW = 1.7;
const COL_BASE = [4, 1];
const ROW_BASE = [1, 1, 1, 1];
const track = (n) => `minmax(0, ${n}fr)`;
const tracksFor = (base, hoveredIndex) =>
  base.map((n, i) => track(i === hoveredIndex ? n * GROW : n)).join(' ');

// `images`: the 5 tile photos from the backend, in TILES order; any missing
// one falls back to the bundled photo
export default function Landing({ images = [] }) {
  const tiles = TILES.map((tile, i) => ({ ...tile, image: images[i], fallback: tile.image }));

  return (
    <>
      <DesktopLanding tiles={tiles} />
      <MobileLanding tiles={tiles} />
    </>
  );
}

function DesktopLanding({ tiles }) {
  const [hovered, setHovered] = useState(null);
  const { lang } = useParams();
  const { t } = useTranslation();

  const cols = tracksFor(COL_BASE, hovered?.axis === 'col' ? hovered.index : -1);
  const rows = tracksFor(ROW_BASE, hovered?.axis === 'row' ? hovered.index : -1);

  return (
    <div
      className="hidden w-full gap-1 overflow-hidden bg-black p-1 md:grid md:h-screen md:grid-cols-(--cols) md:grid-rows-(--rows) md:transition-[grid-template-columns,grid-template-rows] md:duration-1400 md:ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{ '--cols': cols, '--rows': rows }}
      onMouseLeave={() => setHovered(null)}
    >
      {tiles.map((tile) => (
        <Tile
          key={tile.key}
          tile={tile}
          active={hovered?.key === tile.key}
          dimmed={hovered !== null && hovered.key !== tile.key}
          lang={lang}
          t={t}
          onEnter={() => setHovered({ key: tile.key, axis: tile.axis, index: tile.index })}
        />
      ))}
    </div>
  );
}

// One more "slide" beyond the five TILES, for the footer folded into the
// end of the reel - kept separate from TILES itself since it has no
// image/link/title, just a shared index for the dot rail and scroll math.
const FOOTER_INDEX = TILES.length;

/**
 * MobileLanding
 * Full-screen, one-tile-per-viewport version for small screens: swipe (or
 * scroll) vertically through the same tiles reels/shorts-style, with
 * scroll-snap doing the paging. A bouncing chevron hints that the page is
 * scrollable until the visitor moves past the first tile, and a dot rail
 * on the right edge tracks + lets you jump to the current tile (or the
 * footer, folded in as one final, taller slide after the last tile).
 */
function MobileLanding({ tiles }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);
  const { lang } = useParams();
  const { t } = useTranslation();

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    // Every tile is exactly one viewport tall, so scrollTop / clientHeight
    // lands on the tile index directly - but the footer slide afterward is
    // taller than one viewport (real footer content), so that division
    // keeps climbing past FOOTER_INDEX the deeper you scroll into it.
    // Clamping caps it at the footer's own dot instead of an out-of-range one.
    const index = Math.min(Math.round(el.scrollTop / el.clientHeight), FOOTER_INDEX);
    setActiveIndex((prev) => (prev === index ? prev : index));
  };

  const scrollToIndex = (index) => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollTo({ top: index * el.clientHeight, behavior: 'smooth' });
  };

  return (
    <div className="relative md:hidden">
      {/* No overscroll-contain here (unlike the reference this was ported
          from): with the footer now folded in as the reel's own final
          slide (below), there's nothing left to chain-scroll into past it -
          Layout hides its own <Footer/> on mobile for this route (see
          main.jsx) so it isn't rendered a second time right after this block.
          scrollbar-hidden only hides this nested scroller's native browser
          scrollbar; the app-wide SimpleBar scrollbar is turned off entirely
          for this page instead (see home.jsx / index.css). */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="scrollbar-hidden h-dvh w-full snap-y snap-mandatory overflow-y-auto overflow-x-hidden bg-black"
      >
        {tiles.map((tile) => (
          <MobileSlide key={tile.key} tile={tile} lang={lang} t={t} />
        ))}

        {/* Taller than one viewport (real footer content) - scroll-snap
            only aligns its top edge, so the visitor can keep scrolling
            further inside it normally once snapped there. */}
        <div className="snap-start">
          <Footer />
        </div>
      </div>

      {/* Side page indicator */}
      <div className="pointer-events-none absolute right-3 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-2.5">
        {TILES.map((tile, index) => (
          <button
            key={tile.key}
            type="button"
            aria-label={t(tile.titleKey)}
            aria-current={index === activeIndex}
            onClick={() => scrollToIndex(index)}
            className={`pointer-events-auto rounded-full transition-all duration-300 ${
              index === activeIndex ? 'h-5 w-1.5 gold-bg' : 'h-1.5 w-1.5 bg-white/40'
            }`}
          />
        ))}
        <button
          type="button"
          aria-label={t('landing.footerLabel', 'Footer')}
          aria-current={activeIndex === FOOTER_INDEX}
          onClick={() => scrollToIndex(FOOTER_INDEX)}
          className={`pointer-events-auto rounded-full transition-all duration-300 ${
            activeIndex === FOOTER_INDEX ? 'h-5 w-1.5 gold-bg' : 'h-1.5 w-1.5 bg-white/40'
          }`}
        />
      </div>

      {/* Swipe-down hint */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-6 z-30 flex flex-col items-center gap-1 text-white transition-opacity duration-500 ${
          activeIndex === 0 ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <span className="text-[10px] font-black uppercase tracking-widest text-white/80">
          {t('landing.swipeDown', 'Swipe down')}
        </span>
        <ChevronDown className="h-5 w-5 animate-bounce" aria-hidden="true" />
      </div>
    </div>
  );
}

function MobileSlide({ tile, lang, t }) {
  return (
    <Link
      to={`/${lang}${tile.to}`}
      // Only the mobile reel's tiles have an id: the admin preview scrolls
      // to them (on desktop the tiles all fit on one screen)
      id={`landing-${tile.key}`}
      className="relative flex h-dvh w-full snap-start snap-always items-end overflow-hidden"
    >
      <FullImage
        image={tile.image}
        fallbackSrc={tile.fallback}
        alt={t(tile.titleKey)}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
      />

      <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-transparent" />

      <div className="relative flex w-full flex-col p-6 pb-20">
        <h2 className="text-3xl font-black uppercase leading-none tracking-tight text-white">
          {tile.number}. {t(tile.titleKey)}
        </h2>

        <p className="mt-3 max-w-sm text-sm text-gray-200">{t(tile.descKey)}</p>
        <span className="mt-3 inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest gold-text">
          {t(tile.ctaKey)}
          <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

function Tile({ tile, active, dimmed, lang, t, onEnter }) {
  return (
    <Link
      to={`/${lang}${tile.to}`}
      onMouseEnter={onEnter}
      onFocus={onEnter}
      data-tile={tile.key}
      className={`group relative block min-h-64 md:min-h-0 overflow-hidden bg-neutral-950 outline-none transition-[transform,opacity] duration-1000 ease-out ${tile.area} ${
        active ? 'z-10 scale-[1.02] shadow-[0_25px_70px_-20px_rgba(0,0,0,0.65)]' : ''
      } ${dimmed ? 'opacity-70' : 'opacity-100'}`}
    >
      <FullImage
        image={tile.image}
        fallbackSrc={tile.fallback}
        alt={t(tile.titleKey)}
        sizes="(min-width: 768px) 50vw, 100vw"
        className={`absolute inset-0 h-full w-full object-cover transition-all duration-1400 ease-out ${
          active ? 'scale-105' : 'scale-100'
        } ${dimmed ? 'grayscale' : ''}`}
      />

      <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/25 to-transparent" />

      <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
        <h2 className="text-2xl font-black uppercase leading-none tracking-tight text-white sm:text-3xl">
          {tile.number}. {t(tile.titleKey)}
        </h2>

        <div
          className={`overflow-hidden transition-all duration-1000 ease-out ${
            active ? 'mt-3 max-h-40 opacity-100' : 'mt-0 max-h-0 opacity-0'
          }`}
        >
          <p className="max-w-sm text-sm text-gray-200">{t(tile.descKey)}</p>
          <span className="mt-3 inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest gold-text">
            {t(tile.ctaKey)}
            <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
