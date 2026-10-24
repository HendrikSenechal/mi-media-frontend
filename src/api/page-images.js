import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

const API_URL = import.meta.env.VITE_API_URL;

// Photos per work section: a page's gallery numbers them 1-40 across its two
// work sections (the lightbox pages through all of them)
const WORK_SECTION_SIZE = 20;

/** Both work sections' photos as one list, photo 1 at index 0. */
export function workPhotos(images, firstSection, secondSection) {
  return [
    ...Array.from({ length: WORK_SECTION_SIZE }, (_, i) => images?.[firstSection]?.[i]),
    ...(images?.[secondSection] ?? []),
  ];
}

// One image from the API, ready for an <img>: `src` is the largest WebP copy
// (or the original), `srcSet` lists every copy so the browser picks the
// smallest one that is sharp enough, `alt` is in the current language.
// `original` is the uploaded file itself, in full quality; `thumb` the
// smallest copy and `preview` the 960 one (placeholders while a larger one
// loads).
function toImage(media, english) {
  const variants = media.variants ?? [];
  const candidates = [
    ...variants.map((v) => `${v.url} ${v.width}w`),
    // The original as the largest option, when its width is known
    ...(media.width && variants.length ? [`${media.url} ${media.width}w`] : []),
  ];

  return {
    src: variants.at(-1)?.url ?? media.url,
    original: media.url,
    thumb: variants[0]?.url ?? media.url,
    preview: (variants.find((v) => v.width >= 960) ?? variants.at(-1))?.url ?? media.url,
    srcSet: candidates.length > 1 ? candidates.join(', ') : undefined,
    alt: (english ? media.altEn || media.alt : media.alt || media.altEn) || '',
    width: media.width ?? undefined,
    height: media.height ?? undefined,
  };
}

/**
 * <img> attributes for a page image, falling back to the bundled photo and
 * text while the backend's image hasn't loaded (or has no alt text yet).
 * `sizes` tells the browser how wide the image is shown, e.g.
 * '(min-width: 768px) 33vw, 100vw'.
 */
export function imageProps(image, fallbackSrc, fallbackAlt = '', sizes = '100vw') {
  return {
    src: image?.src ?? fallbackSrc,
    srcSet: image?.srcSet,
    sizes: image?.srcSet ? sizes : undefined,
    alt: image?.alt || fallbackAlt,
  };
}

/** Just the URL of a page image (for posters and backgrounds). */
export const imageSrc = (image, fallbackSrc) => image?.src ?? fallbackSrc;

/**
 * The images of a website page from the backend (managed in the admin), as
 * { [section]: [image, image, ...] } in slot order, each image
 * { src, srcSet, alt, width, height } (videos only have a src). Null while
 * loading, when the API isn't configured or can't be reached - components
 * then fall back to the images bundled with the site, so the page always
 * shows something.
 */
export function usePageImages(page) {
  const { i18n } = useTranslation();
  const english = i18n.resolvedLanguage === 'en';
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!API_URL) return undefined;

    const controller = new AbortController();

    fetch(`${API_URL}/pages/${page}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => json && setData(json))
      .catch(() => {});

    return () => controller.abort();
  }, [page]);

  return useMemo(() => {
    if (!data) return null;

    return Object.fromEntries(
      Object.entries(data.sections).map(([section, images]) => [
        section,
        // Index by position, so an empty slot stays empty instead of
        // shifting the images after it
        images.reduce((list, image) => {
          list[image.position - 1] = toImage(image.media, english);
          return list;
        }, []),
      ]),
    );
  }, [data, english]);
}
