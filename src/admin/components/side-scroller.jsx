import { useEffect, useRef, useState } from 'react';
import { behavior } from '../side-scroll.js';

const MIN_THUMB = 48;

// Whether something under the mouse, within `area`, can itself still scroll this way (up or down)
function scrollsItself(target, area, delta) {
  for (let el = target; el && el !== area; el = el.parentElement) {
    const left = delta < 0 ? el.scrollTop : el.scrollHeight - el.clientHeight - el.scrollTop;
    if (left > 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) return true;
  }
  return false;
}

/**
 * Items beside each other that scroll sideways. Instead of a scroll bar: a
 * rectangle above them that moves along and can be dragged. The mouse wheel
 * scrolls them from anywhere in the work area; an item that scrolls up and
 * down itself does that first, and at its end the next scroll moves them.
 * `dragging`: something is being dragged over them.
 */
export default function SideScroller({ dragging, children }) {
  const scrollerRef = useRef(null);
  const rowRef = useRef(null);
  const trackRef = useRef(null);
  const grab = useRef(null);
  const [grabbing, setGrabbing] = useState(false);
  const [view, setView] = useState({ left: 0, visible: 1, total: 1 });

  const measure = () => {
    const { scrollLeft, clientWidth, scrollWidth } = scrollerRef.current;
    setView({ left: scrollLeft, visible: clientWidth, total: scrollWidth });
  };

  // Its own size, or its items' (one folds)
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(scrollerRef.current);
    observer.observe(rowRef.current);
    return () => observer.disconnect();
  }, []);

  // Not through onWheel: React's can't keep the page from scrolling along
  useEffect(() => {
    const scroller = scrollerRef.current;
    const area = scroller.closest('[data-work-area]') ?? scroller;
    let target = 0;
    let last = 0;
    let lastInside = -Infinity;
    const onWheel = (e) => {
      const sideways = Math.abs(e.deltaX) >= Math.abs(e.deltaY);
      // Zooming, or what the browser does by itself
      if (e.ctrlKey || (sideways && scroller.contains(e.target))) return;
      // Still going: an item that comes under the mouse doesn't take over
      const going = e.timeStamp - last < 250;
      // On a phone's width the page itself scrolls up and down
      if (!window.matchMedia('(min-width: 48rem)').matches) return;
      if (!going && !sideways) {
        if (scrollsItself(e.target, area, e.deltaY)) {
          lastInside = e.timeStamp;
          return;
        }
        // Just reached its end: only a new scroll moves the board
        if (e.timeStamp - lastInside < 250) {
          lastInside = e.timeStamp;
          return;
        }
      }
      const end = scroller.scrollWidth - scroller.clientWidth;
      const delta = (sideways ? e.deltaX : e.deltaY) * (e.deltaMode ? 40 : 1);
      // A next notch adds to where the last one was still going
      const from = going ? target : scroller.scrollLeft;
      const to = Math.min(end, Math.max(0, from + delta));
      if (Math.abs(to - scroller.scrollLeft) < 1) return;
      e.preventDefault();
      target = to;
      last = e.timeStamp;
      // A wheel goes in notches, a touchpad is smooth by itself
      scroller.scrollTo({ left: to, behavior: Math.abs(delta) < 50 ? 'auto' : behavior() });
    };
    area.addEventListener('wheel', onWheel, { passive: false });
    return () => area.removeEventListener('wheel', onWheel);
  }, []);

  const room = view.total - view.visible;
  const overflows = room > 1;
  const share = view.visible / view.total;
  const progress = overflows ? Math.min(1, Math.max(0, view.left / room)) : 0;
  const thumbWidth = `max(${MIN_THUMB}px, ${share * 100}%)`;

  const onPointerDown = (e) => {
    if (e.button) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { x: e.clientX, left: scrollerRef.current.scrollLeft, travel: trackRef.current.clientWidth - e.currentTarget.offsetWidth };
    setGrabbing(true);
  };
  const onPointerMove = (e) => {
    const from = grab.current;
    if (from?.travel > 0) scrollerRef.current.scrollLeft = from.left + ((e.clientX - from.x) / from.travel) * room;
  };
  const release = () => {
    grab.current = null;
    setGrabbing(false);
  };

  return (
    <>
      {overflows && (
        // As wide as what's above it; only the rectangle shows
        <div ref={trackRef} aria-hidden="true" className="-my-1.5 h-2 shrink-0">
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={release}
            onPointerCancel={release}
            style={{ width: thumbWidth, marginLeft: `calc((100% - ${thumbWidth}) * ${progress})` }}
            className={`relative h-full touch-none rounded-sm transition-colors before:absolute before:-inset-y-2 before:inset-x-0 ${grabbing ? 'cursor-grabbing bg-neutral-500 admin-dark:bg-neutral-400' : 'cursor-grab bg-neutral-300 hover:bg-neutral-400 admin-dark:bg-neutral-600 admin-dark:hover:bg-neutral-500'}`}
          />
        </div>
      )}
      <div className="relative max-md:-mx-6 md:min-h-80 md:flex-1">
        <div
          ref={scrollerRef}
          data-side-scroller
          onScroll={measure}
          // Snaps when swiped on a phone; elsewhere that would pull the wheel back
          className={`scroll-px-6 overflow-x-auto [scrollbar-width:none] md:h-full md:scroll-px-14 md:overflow-y-hidden md:rounded-card ${grabbing || dragging ? '' : 'max-md:snap-x'}`}
        >
          <div ref={rowRef} className="flex w-max gap-3 max-md:px-6 md:h-full">
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
