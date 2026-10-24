import { useEffect, useRef, useState } from 'react';
import { imageProps } from '../../api/page-images.js';

/**
 * A large page image (hero, landing tiles) in two steps: first the WebP copy
 * that fits the screen (srcSet + `sizes`), then, once that one is in, the
 * original in full quality, fading in over it. Both get `className`, so they
 * line up (absolute inset-0, object-cover and the like). The bundled photo
 * (no backend image) has no original and stays a single image.
 */
export default function FullImage({ image, fallbackSrc, alt = '', sizes, className = '', ...props }) {
  const [shown, setShown] = useState(false);
  const [full, setFull] = useState(false);
  const base = useRef(null);
  const original = image?.original;

  // A prerendered page can finish the first image before React listens
  useEffect(() => {
    if (base.current?.complete && base.current.naturalWidth) setShown(true);
  }, []);

  // The tiles already animate (zoom, grayscale): keep their transition
  const fade = className.includes('transition') ? '' : 'transition-opacity duration-700';

  return (
    <>
      <img
        {...imageProps(image, fallbackSrc, alt, sizes)}
        {...props}
        ref={base}
        onLoad={() => setShown(true)}
        className={className}
      />
      {original && shown && (
        <img
          src={original}
          alt=""
          aria-hidden="true"
          decoding="async"
          loading={props.loading}
          onLoad={() => setFull(true)}
          className={`${className} ${fade} ${full ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </>
  );
}
