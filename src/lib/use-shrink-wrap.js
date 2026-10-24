import { useLayoutEffect, useRef } from 'react';

/**
 * Shrink an element's width to its longest rendered line. A block of text
 * that wraps keeps the full available width, so anything placed beside it
 * (like the gold rules around an eyebrow) ends up far from the words; CSS
 * has no way to size a box to its wrapped lines. Re-measures on window
 * resize and once the web font has loaded.
 */
export function useShrinkWrap() {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const fit = () => {
      el.style.width = '';
      const range = document.createRange();
      range.selectNodeContents(el);
      // Fragments on the same line share a top; a line's width runs from
      // its leftmost fragment to its rightmost one.
      const lines = new Map();
      for (const r of range.getClientRects()) {
        if (!r.width) continue;
        const top = Math.round(r.top);
        const line = lines.get(top) ?? { left: r.left, right: r.right };
        lines.set(top, { left: Math.min(line.left, r.left), right: Math.max(line.right, r.right) });
      }
      if (lines.size < 2) return; // one line already hugs its text
      const widest = Math.max(...[...lines.values()].map((l) => l.right - l.left));
      el.style.width = `${Math.ceil(widest)}px`;
    };

    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return ref;
}
