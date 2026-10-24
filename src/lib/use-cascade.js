import { useEffect, useRef, useState } from 'react';

// How far apart the steps of a cascade start.
export const CASCADE_STEP_MS = 120;

/**
 * Reveal a block once, as soon as `ref`'s element scrolls into view - same
 * trigger zone as the site's data-aos observer (see layout.jsx) - so its
 * parts can cascade in with cascadeStyle() instead of each waiting for its
 * own scroll position.
 */
export function useCascade() {
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { root: document.querySelector('.simplebar-content-wrapper'), rootMargin: '0px 0px -120px 0px', threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return [ref, revealed];
}

/**
 * Inline style for step `step` of a cascade: fade up, delayed by its place
 * in the order. Inline (not className) so it survives className changes on
 * the same element.
 */
export function cascadeStyle(revealed, step) {
  const delay = step * CASCADE_STEP_MS;
  return {
    opacity: revealed ? 1 : 0,
    transform: revealed ? 'none' : 'translateY(20px)',
    transition: `opacity 500ms ease-out ${delay}ms, transform 500ms ease-out ${delay}ms`,
  };
}
