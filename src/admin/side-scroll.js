// Shared by SideScroller and what's in it
export const behavior = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
const paddingOf = (scroller) => parseFloat(getComputedStyle(scroller).scrollPaddingLeft) || 0;
// How far to scroll for this item to stand at the left
const startOf = (scroller, item) => item.getBoundingClientRect().left - scroller.getBoundingClientRect().left + scroller.scrollLeft - paddingOf(scroller);

/** Scrolls an item of a SideScroller into full view, no further than needed */
export function revealItem(item) {
  const scroller = item?.closest('[data-side-scroller]');
  if (!scroller) return;
  const start = startOf(scroller, item);
  const end = start + item.offsetWidth + 2 * paddingOf(scroller) - scroller.clientWidth;
  if (scroller.scrollLeft > start) scroller.scrollTo({ left: start, behavior: behavior() });
  else if (scroller.scrollLeft < end) scroller.scrollTo({ left: Math.min(start, end), behavior: behavior() });
}
