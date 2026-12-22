import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// How long the pointer rests on an item before its card shows
const DELAY_MS = 250;
// Space between the item and its card, and the card and the window's edge
const GAP = 6;
const EDGE = 8;

/**
 * A card with an item's details in the style of the webapp, instead of the
 * browser's own tooltip: shows when the pointer rests on it, or when it has
 * keyboard focus. `lines`: the first one is the title, the others below it;
 * empty ones are left out. On the page's body, so a calendar cell that
 * cuts off its overflow doesn't cut it off; below the item, or above it
 * when there's no room.
 */
export default function HoverCard({ lines, accent, children, className = '' }) {
  const [shown, setShown] = useState(false);
  const [place, setPlace] = useState(null);
  const ref = useRef(null);
  const cardRef = useRef(null);
  const timer = useRef(null);

  const show = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setShown(true), DELAY_MS);
  };
  const hide = () => {
    clearTimeout(timer.current);
    setShown(false);
    setPlace(null);
  };

  // Where it fits: measured once it's there
  useLayoutEffect(() => {
    if (!shown || !ref.current || !cardRef.current) return;
    const item = ref.current.getBoundingClientRect();
    const card = cardRef.current.getBoundingClientRect();
    const below = item.bottom + GAP + card.height <= window.innerHeight - EDGE;
    setPlace({
      top: below ? item.bottom + GAP : Math.max(EDGE, item.top - GAP - card.height),
      left: Math.max(EDGE, Math.min(item.left, window.innerWidth - EDGE - card.width)),
    });
  }, [shown]);

  const [title, ...rest] = lines.filter(Boolean);

  return (
    <div ref={ref} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onClick={hide} className={`min-w-0 ${className}`}>
      {children}
      {shown &&
        createPortal(
          <div
            ref={cardRef}
            role="tooltip"
            style={place ? { top: place.top, left: place.left } : { top: 0, left: 0, visibility: 'hidden' }}
            className="admin-menu-in pointer-events-none fixed z-50 w-max max-w-72 overflow-hidden rounded-card border border-neutral-200 bg-white text-sm shadow-xl shadow-black/10 admin-dark:border-neutral-700 admin-dark:bg-neutral-800 admin-dark:text-white"
          >
            {accent && <div className="h-1" style={{ backgroundColor: accent }} />}
            <div className="flex flex-col gap-1 px-3.5 py-2.5">
              <p className="font-semibold leading-snug">{title}</p>
              {rest.map((line, index) => (
                <p key={index} className="leading-snug text-neutral-500 admin-dark:text-neutral-400">
                  {line}
                </p>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
