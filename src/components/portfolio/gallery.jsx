import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { assetUrl } from '../../lib/assets.js';

// Full-size original: only loaded in the lightbox.
const photoUrl = (prtfTitle, n) => assetUrl(`prtf-${prtfTitle}/prtf-${prtfTitle}-${n}.jpg`);

// Compressed version for the mosaic (825px or 407px wide), made by
// scripts/resize-photos.mjs (`pnpm photos`).
const tileUrl = (prtfTitle, n) => assetUrl(`prtf-${prtfTitle}/sized/prtf-${prtfTitle}-${n}.jpg`);

// One thumbnail. Defined at module level (not inside Gallery) so React
// doesn't remount every image - and replay its fade-in - each time the
// lightbox opens or closes. loading="lazy" also stops the two layouts that
// are hidden at the current breakpoint from downloading their images.
function Pic({ src, alt, onOpen, w = '100%', h, p = 'p-1' }) {
  return (
    <div data-aos="fade-up" data-aos-duration="400" style={{ width: w, height: h }}>
      <div className={p}>
        <button type="button" className="group relative block w-full overflow-hidden cursor-pointer" onClick={onOpen}>
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-400 ease-in-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-black/30 opacity-0 transition-opacity duration-400 ease-in-out group-hover:opacity-100 pointer-events-none" />
        </button>
      </div>
    </div>
  );
}

/**
 * Gallery
 * 20 photos per batch (`count` 0 -> photos 1-20, 1 -> 21-40), laid out in a
 * hand-tuned mosaic per breakpoint, with a lightbox that pages through all
 * `limit` photos of the portfolio.
 */
function Gallery({ prtfTitle, count, limit, altTitle }) {
  const { t } = useTranslation();
  const [image, setImage] = useState(1);
  const [isVisible, setIsVisible] = useState(false);

  const altFor = (n) => t('seo.galleryAlt', { title: altTitle, n });

  const hideCard = () => setIsVisible(false);
  const prevCard = () => setImage((prev) => (prev > 1 ? prev - 1 : limit));
  const nextCard = () => setImage((prev) => (prev < limit ? prev + 1 : 1));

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

  // Thumbnail for photo n of this batch.
  const pic = (n, props = {}) => {
    const index = count * 20 + n;
    return (
      <Pic
        key={`${n}-${props.w ?? ''}`}
        src={tileUrl(prtfTitle, index)}
        alt={altFor(index)}
        onOpen={() => {
          setImage(index);
          setIsVisible(true);
        }}
        {...props}
      />
    );
  };

  return (
    <div className="relative">
      {/* Overlay viewer */}
      {isVisible && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center" onClick={hideCard}>
          <button
            type="button"
            onClick={hideCard}
            aria-label={t('common.close', 'Close')}
            className="absolute top-6 right-6 text-white text-4xl cursor-pointer"
          >
            ×
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              prevCard();
            }}
            aria-label={t('common.previous', 'Previous')}
            className="absolute left-6 text-white text-5xl select-none cursor-pointer"
          >
            ‹
          </button>

          <img
            src={photoUrl(prtfTitle, image)}
            className="max-h-screen max-w-full object-contain"
            alt={altFor(image)}
            onClick={(e) => e.stopPropagation()}
          />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              nextCard();
            }}
            aria-label={t('common.next', 'Next')}
            className="absolute right-6 text-white text-5xl select-none cursor-pointer"
          >
            ›
          </button>
        </div>
      )}
      {/*laptop layout*/}
      <div className="hidden lg:block">
        {/* Grid layout */}
        <div className="grid grid-cols-6 gap-0">
          <div>
            {pic(1)}
            {pic(2)}
          </div>
          <div className="col-span-2">
            {pic(3)}
            <div className="flex">
              {pic(4, { w: '50%' })}
              {pic(5, { w: '50%' })}
            </div>
          </div>

          <div className="col-span-2">
            <div className="flex">
              {pic(6, { w: '50%' })}
              {pic(7, { w: '50%' })}
            </div>
            {pic(8)}
          </div>

          <div>
            {pic(9)}
            {pic(10)}
          </div>
        </div>

        <div className="grid grid-cols-6 gap-0">
          <div className="col-span-2">
            <div className="flex">
              {pic(11, { w: '50%' })}
              {pic(12, { w: '50%' })}
            </div>
            {pic(13)}
          </div>
          <div className="col-span-2">
            {pic(14)}
            <div className="flex">
              {pic(15, { w: '50%' })}
              {pic(16, { w: '50%' })}
            </div>
          </div>
          <div className="col-span-2">
            <div className="flex">
              {pic(17, { w: '50%' })}
              {pic(18, { w: '50%' })}
            </div>
            {pic(19)}
          </div>
        </div>
      </div>

      {/*tablet layout*/}
      <div className="hidden sm:block lg:hidden">
        {/* Grid layout */}
        <div className="grid grid-cols-4 gap-0">

          <div className="col-span-2">
            {pic(1)}
            <div className="flex">
              {pic(3, { w: '50%' })}
              {pic(4, { w: '50%' })}
            </div>
          </div>

          <div className="col-span-2">
            <div className="flex">
              {pic(5, { w: '50%' })}
              {pic(6, { w: '50%' })}
            </div>
            {pic(7)}
          </div>

          {pic(2)}

          <div className="col-span-2">
            {pic(8)}
          </div>
          <div>
            {pic(10)}
            {pic(12)}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-0">

          <div className="col-span-2">
            <div className="flex">
              {pic(13, { w: '50%' })}
              {pic(14, { w: '50%' })}
            </div>
            {pic(11)}
          </div>

          <div className="col-span-2">
            {pic(17)}
            <div className="flex">
              {pic(15, { w: '50%' })}
              {pic(16, { w: '50%' })}
            </div>
          </div>

          <div>
            {pic(19)}
            {pic(20)}
          </div>

          <div className="col-span-2">
            {pic(18)}
          </div>

          {pic(9)}
        </div>

      </div>

      {/*phone layout*/}
      <div className="visible sm:hidden">
        {/* Grid layout */}
        {pic(1)}

        <div className="flex">
          <div className="w-1/2">
            {pic(2, { w: '100%' })}
          </div>

          <div className="w-1/2 flex-col">
            {pic(3, { w: '100%' })}
            {pic(4, { w: '100%' })}
          </div>
        </div>

        <div className="flex">
          {pic(11, { w: '50%' })}
          {pic(12, { w: '50%' })}
        </div>

        <div className="flex">
          {pic(15, { w: '50%' })}
          {pic(16, { w: '50%' })}
        </div>

        {pic(8)}

        <div className="flex">
          {pic(5, { w: '50%' })}
          {pic(6, { w: '50%' })}
        </div>

        <div className="flex">
          <div className="w-1/2">
            {pic(9, { w: '100%' })}
          </div>

          <div className="w-1/2 flex-col">
            {pic(7, { w: '100%' })}
            {pic(10, { w: '100%' })}
          </div>
        </div>

        {pic(13)}

        <div className="flex">
          {pic(14, { w: '50%' })}
          {pic(19, { w: '50%' })}
        </div>

        <div className="grid grid-cols-2 gap-0">
          {pic(17)}
          {pic(20)}
        </div>

        {pic(18)}

      </div>
    </div>
  );
}

export default Gallery;
