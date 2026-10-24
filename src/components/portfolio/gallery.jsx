import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { LoaderCircle } from 'lucide-react';
import { assetUrl } from '../../lib/assets.js';
import { imageProps } from '../../api/page-images.js';

// Full-size original: only loaded in the lightbox.
const photoUrl = (prtfTitle, n) => assetUrl(`prtf-${prtfTitle}/prtf-${prtfTitle}-${n}.jpg`);

// Compressed version for the mosaic (825px or 407px wide), made by
// scripts/resize-photos.mjs (`pnpm photos`).
const tileUrl = (prtfTitle, n) => assetUrl(`prtf-${prtfTitle}/sized/prtf-${prtfTitle}-${n}.jpg`);

// The shape of each tile, by its number in the batch (1-20): the mosaics
// below are laid out for these, so their columns line up. Photos 2 and 9 are
// portrait (3:4), every other one landscape (3:2). The tile keeps this shape
// whatever photo is in it (a different size or shape is cropped to fit,
// around its centre), so an uploaded photo never breaks the layout.
const PORTRAIT_SLOTS = [2, 9];

const tileRatio = (n) => (PORTRAIT_SLOTS.includes(n) ? '3 / 4' : '3 / 2');

// One thumbnail. Defined at module level (not inside Gallery) so React
// doesn't remount every image - and replay its fade-in - each time the
// lightbox opens or closes. Lazy loading also stops the two layouts that
// are hidden at the current breakpoint from downloading their images.
// `ratio`: the tile's shape (tileRatio), as a CSS aspect-ratio
// `eager`: load now instead of when it scrolls near (see useEagerLayout)
function Pic({ src, srcSet, sizes, alt, onOpen, ratio, eager = false, w = '100%', h, p = 'p-1' }) {
  return (
    <div data-aos="fade-up" data-aos-duration="400" style={{ width: w, height: h }}>
      <div className={p}>
        <button
          type="button"
          className="group relative block w-full overflow-hidden cursor-pointer"
          style={{ aspectRatio: ratio }}
          onClick={onOpen}
        >
          <img
            src={src}
            srcSet={srcSet}
            sizes={sizes}
            alt={alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-400 ease-in-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-black/30 opacity-0 transition-opacity duration-400 ease-in-out group-hover:opacity-100 pointer-events-none" />
        </button>
      </div>
    </div>
  );
}

// Tailwind's breakpoints for the three mosaics below (sm, lg)
const LAYOUT_QUERIES = { laptop: '(min-width: 1024px)', tablet: '(min-width: 640px)' };
const currentLayout = () => {
  if (window.matchMedia(LAYOUT_QUERIES.laptop).matches) return 'laptop';
  return window.matchMedia(LAYOUT_QUERIES.tablet).matches ? 'tablet' : 'phone';
};

// After the page itself has loaded, how long to wait before loading the rest
// of the mosaic (ms): leaves room for anything the page still started
const EAGER_DELAY = 1000;

/**
 * Which mosaic layout should load all its photos now, or null (yet). The
 * tiles load lazily (as they scroll near) until the page has finished
 * loading; then, once the browser is idle, every tile of the visible layout
 * loads, so the photos are there before you scroll to them. The hidden
 * layouts never load: they'd download every photo twice more.
 */
function useEagerLayout() {
  const [layout, setLayout] = useState(null);

  useEffect(() => {
    let timer;
    let idle;
    let ready = false;
    const update = () => ready && setLayout(currentLayout());

    const start = () => {
      timer = setTimeout(() => {
        const go = () => {
          ready = true;
          update();
        };
        if (window.requestIdleCallback) idle = window.requestIdleCallback(go, { timeout: 2000 });
        else go();
      }, EAGER_DELAY);
    };
    // On a first visit, after the page's own load; when navigating within
    // the site the page has long loaded, so just after the delay
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });

    // A window that's resized into another layout loads that one instead
    const queries = Object.values(LAYOUT_QUERIES).map((q) => window.matchMedia(q));
    queries.forEach((q) => q.addEventListener('change', update));

    return () => {
      clearTimeout(timer);
      if (idle) window.cancelIdleCallback?.(idle);
      window.removeEventListener('load', start);
      queries.forEach((q) => q.removeEventListener('change', update));
    };
  }, []);

  return layout;
}

/**
 * Gallery
 * 20 photos per batch (`count` 0 -> photos 1-20, 1 -> 21-40), laid out in a
 * hand-tuned mosaic per breakpoint, with a lightbox that pages through all
 * `limit` photos of the portfolio. `photos` (optional) are the backend's
 * images for photos 1..limit ({ src, srcSet, alt }), used in both the mosaic
 * and the lightbox; any photo missing there falls back to the bundled files.
 */
function Gallery({ prtfTitle, count, limit, altTitle, photos = [] }) {
  const { t } = useTranslation();
  const [image, setImage] = useState(1);
  const [isVisible, setIsVisible] = useState(false);
  // The original (full-size) photo the lightbox has finished loading
  const [loadedOriginal, setLoadedOriginal] = useState(null);
  const eagerLayout = useEagerLayout();

  const altFor = (n) => t('seo.galleryAlt', { title: altTitle, n });

  const hideCard = () => setIsVisible(false);
  const prevCard = () => setImage((prev) => (prev > 1 ? prev - 1 : limit));
  const nextCard = () => setImage((prev) => (prev < limit ? prev + 1 : 1));

  // The lightbox photo: the original upload, in full quality, at most as
  // tall and as wide as the screen. It builds up so it never feels slow: the
  // photo's box gets its shape straight away with the small copy the mosaic
  // already loaded, the 960 copy (~40 KB) shows on top of it moments later,
  // and the original (~700 KB) replaces both once it's in.
  const lightbox = (n) => {
    const photo = photos[n - 1];
    if (!photo?.original) return null;
    const ratio = photo.width && photo.height ? photo.width / photo.height : 1.5;
    const width = `min(100vw, ${Math.round(ratio * 1000) / 10}vh)`;
    return { photo, ratio, width };
  };

  // The previous and next photo's 960 copy load in the background, so
  // paging shows a sharp photo at once (their originals only on opening)
  useEffect(() => {
    if (!isVisible) return;
    for (const n of [image > 1 ? image - 1 : limit, image < limit ? image + 1 : 1]) {
      const next = lightbox(n);
      if (next) new Image().src = next.photo.preview;
    }
    // lightbox() only reads `photos`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible, image, limit, photos]);

  useEffect(() => {
    if (!isVisible) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsVisible(false);
      if (e.key === 'ArrowLeft') setImage((prev) => (prev > 1 ? prev - 1 : limit));
      if (e.key === 'ArrowRight') setImage((prev) => (prev < limit ? prev + 1 : 1));
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, limit]);

  // Thumbnail for photo n of this batch. `vw`: how much of the screen's width
  // the tile takes in its layout, so the browser loads a copy that's sharp
  // enough for it (larger on high-resolution screens) and no larger.
  const pic = (n, { vw, ...props } = {}) => {
    const index = count * 20 + n;
    return (
      <Pic
        key={`${n}-${props.w ?? ''}`}
        {...imageProps(photos[index - 1], tileUrl(prtfTitle, index), altFor(index), `${vw}vw`)}
        ratio={tileRatio(n)}
        onOpen={() => {
          setImage(index);
          setIsVisible(true);
        }}
        {...props}
      />
    );
  };

  // The photo open in the lightbox (null for a bundled photo)
  const current = isVisible ? lightbox(image) : null;

  // A tile in each layout, with its width by default: laptop 1 of 6 columns,
  // tablet 1 of 4, phone half the width. Wider tiles pass their own `vw`.
  // A little under the exact share: the section's side padding and each
  // tile's own padding take the rest (measured).
  // Each loads all its photos once the page has loaded, when it's the
  // layout on screen (useEagerLayout).
  const lap = (n, props = {}) => pic(n, { vw: 16, eager: eagerLayout === 'laptop', ...props });
  const tab = (n, props = {}) => pic(n, { vw: 24, eager: eagerLayout === 'tablet', ...props });
  const phone = (n, props = {}) => pic(n, { vw: 46, eager: eagerLayout === 'phone', ...props });

  return (
    <div className="relative">
      {/* Overlay viewer: on <body>, as a parent with a backdrop filter (the
          wedding page) would otherwise make "fixed" relative to itself */}
      {isVisible && createPortal(
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center">
          {current ? (
            // Three layers, each loading as an image of its own: the small
            // copy the mosaic already loaded (the frame's background), the
            // 960 copy over it, and the original on top, which covers both
            // once it's in. A new element per photo, so they show again.
            <div
              key={image}
              className="relative bg-cover bg-center"
              style={{
                width: current.width,
                aspectRatio: current.ratio,
                backgroundImage: `url(${current.photo.thumb})`,
              }}
            >
              <img src={current.photo.preview} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full" />
              <img
                src={current.photo.original}
                alt={current.photo.alt || altFor(image)}
                onLoad={() => setLoadedOriginal(current.photo.original)}
                className="relative block h-full w-full"
              />
              {/* Until the original is in */}
              {loadedOriginal !== current.photo.original && (
                <div
                  role="status"
                  aria-label={t('common.loading', 'Loading')}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/50 p-3"
                >
                  <LoaderCircle className="h-12 w-12 animate-spin text-white" aria-hidden="true" />
                </div>
              )}
            </div>
          ) : (
            // The bundled photo (no backend)
            <img src={photoUrl(prtfTitle, image)} alt={altFor(image)} className="max-h-screen max-w-full object-contain" />
          )}

          {/* Previous / next: each half of the screen, photo included */}
          <button
            type="button"
            onClick={prevCard}
            aria-label={t('common.previous', 'Previous')}
            className="group absolute inset-y-0 left-0 flex w-1/2 cursor-pointer items-center justify-start pl-4 sm:pl-6 text-white text-5xl select-none"
          >
            <span className="drop-shadow-md transition-transform group-hover:-translate-x-1">‹</span>
          </button>
          <button
            type="button"
            onClick={nextCard}
            aria-label={t('common.next', 'Next')}
            className="group absolute inset-y-0 right-0 flex w-1/2 cursor-pointer items-center justify-end pr-4 sm:pr-6 text-white text-5xl select-none"
          >
            <span className="drop-shadow-md transition-transform group-hover:translate-x-1">›</span>
          </button>

          <button
            type="button"
            onClick={hideCard}
            aria-label={t('common.close', 'Close')}
            className="absolute top-3 right-3 z-10 px-3 text-white text-7xl leading-none cursor-pointer drop-shadow-md sm:top-4 sm:right-4"
          >
            ×
          </button>
        </div>,
        document.body,
      )}
      {/*laptop layout*/}
      <div className="hidden lg:block">
        {/* Grid layout */}
        <div className="grid grid-cols-6 gap-0">
          <div>
            {lap(1)}
            {lap(2)}
          </div>
          <div className="col-span-2">
            {lap(3, { vw: 32 })}
            <div className="flex">
              {lap(4, { w: '50%' })}
              {lap(5, { w: '50%' })}
            </div>
          </div>

          <div className="col-span-2">
            <div className="flex">
              {lap(6, { w: '50%' })}
              {lap(7, { w: '50%' })}
            </div>
            {lap(8, { vw: 32 })}
          </div>

          <div>
            {lap(9)}
            {lap(10)}
          </div>
        </div>

        <div className="grid grid-cols-6 gap-0">
          <div className="col-span-2">
            <div className="flex">
              {lap(11, { w: '50%' })}
              {lap(12, { w: '50%' })}
            </div>
            {lap(13, { vw: 32 })}
          </div>
          <div className="col-span-2">
            {lap(14, { vw: 32 })}
            <div className="flex">
              {lap(15, { w: '50%' })}
              {lap(16, { w: '50%' })}
            </div>
          </div>
          <div className="col-span-2">
            <div className="flex">
              {lap(17, { w: '50%' })}
              {lap(18, { w: '50%' })}
            </div>
            {lap(19, { vw: 32 })}
          </div>
        </div>
      </div>

      {/*tablet layout*/}
      <div className="hidden sm:block lg:hidden">
        {/* Grid layout */}
        <div className="grid grid-cols-4 gap-0">

          <div className="col-span-2">
            {tab(1, { vw: 48 })}
            <div className="flex">
              {tab(3, { w: '50%' })}
              {tab(4, { w: '50%' })}
            </div>
          </div>

          <div className="col-span-2">
            <div className="flex">
              {tab(5, { w: '50%' })}
              {tab(6, { w: '50%' })}
            </div>
            {tab(7, { vw: 48 })}
          </div>

          {tab(2)}

          <div className="col-span-2">
            {tab(8, { vw: 48 })}
          </div>
          <div>
            {tab(10)}
            {tab(12)}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-0">

          <div className="col-span-2">
            <div className="flex">
              {tab(13, { w: '50%' })}
              {tab(14, { w: '50%' })}
            </div>
            {tab(11, { vw: 48 })}
          </div>

          <div className="col-span-2">
            {tab(17, { vw: 48 })}
            <div className="flex">
              {tab(15, { w: '50%' })}
              {tab(16, { w: '50%' })}
            </div>
          </div>

          <div>
            {tab(19)}
            {tab(20)}
          </div>

          <div className="col-span-2">
            {tab(18, { vw: 48 })}
          </div>

          {tab(9)}
        </div>

      </div>

      {/*phone layout*/}
      <div className="visible sm:hidden">
        {/* Grid layout */}
        {phone(1, { vw: 92 })}

        <div className="flex">
          <div className="w-1/2">
            {phone(2, { w: '100%' })}
          </div>

          <div className="w-1/2 flex-col">
            {phone(3, { w: '100%' })}
            {phone(4, { w: '100%' })}
          </div>
        </div>

        <div className="flex">
          {phone(11, { w: '50%' })}
          {phone(12, { w: '50%' })}
        </div>

        <div className="flex">
          {phone(15, { w: '50%' })}
          {phone(16, { w: '50%' })}
        </div>

        {phone(8, { vw: 92 })}

        <div className="flex">
          {phone(5, { w: '50%' })}
          {phone(6, { w: '50%' })}
        </div>

        <div className="flex">
          <div className="w-1/2">
            {phone(9, { w: '100%' })}
          </div>

          <div className="w-1/2 flex-col">
            {phone(7, { w: '100%' })}
            {phone(10, { w: '100%' })}
          </div>
        </div>

        {phone(13, { vw: 92 })}

        <div className="flex">
          {phone(14, { w: '50%' })}
          {phone(19, { w: '50%' })}
        </div>

        <div className="grid grid-cols-2 gap-0">
          {phone(17)}
          {phone(20)}
        </div>

        {phone(18, { vw: 92 })}

      </div>
    </div>
  );
}

export default Gallery;
