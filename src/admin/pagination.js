import { useEffect, useRef, useState } from 'react';

// Long lists in the webapp, a page at a time: the API sends one page and the
// total (?page=2&limit=20)

export const PAGE_SIZE = 20;
export const PAGE_SIZES = [5, 10, 15, 20, 50, 100];
// As many rows as fit on the screen, without scrolling
export const FIT = 'fit';

// The chosen size, remembered in this browser for every list; what fits on
// the screen until one is chosen
const STORAGE_KEY = 'admin.pageSize';

function storedPageSize() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const size = Number(stored);
    return PAGE_SIZES.includes(size) ? size : FIT;
  } catch {
    return FIT;
  }
}

/**
 * How many of `list`'s rows fit on the screen (the scroll area) without
 * scrolling, with all that's above and below it on the page: whole lines of a
 * grid, by their real heights, and past the last one by their average. `full`
 * when there are more rows now than fit; null until it has a row to measure.
 */
function rowsThatFit(list) {
  const boxes = [...list.children].map((row) => row.getBoundingClientRect());
  if (!boxes.length) return null;
  const scroller = list.closest('.overflow-auto');
  const page = scroller?.firstElementChild ?? document.body;
  const height = scroller ? scroller.clientHeight : window.innerHeight;

  // The lines, from the first one's top; in a grid several rows are on one
  const start = boxes[0].top;
  const perLine = boxes.filter((box) => Math.abs(box.top - start) < 2).length;
  const bottoms = [];
  for (let i = 0; i < boxes.length; i += perLine) {
    bottoms.push(Math.max(...boxes.slice(i, i + perLine).map((box) => box.bottom)) - start);
  }
  const used = bottoms.at(-1);
  const around = page.getBoundingClientRect();
  const room = height - (around.height - used);

  const fitting = bottoms.filter((bottom) => bottom <= room + 1).length;
  if (fitting < bottoms.length) return { size: Math.max(1, fitting) * perLine, full: true };
  const gap = boxes[perLine] ? boxes[perLine].top - start - bottoms[0] : 0;
  const more = Math.floor((room + 1 - used) / ((used + gap) / bottoms.length));
  return { size: (fitting + Math.max(0, more)) * perLine, full: false };
}

/**
 * The page to ask for and its size. A new `resetKey` (the search and
 * filters) or size starts again at page 1. Hand each answer's total to
 * `onTotal`: a page past the end (after a delete, say) then moves to the
 * last one. With "fit" chosen, put `fitRef` on the list (its rows as
 * its children): the size follows the screen.
 */
export function usePage(resetKey) {
  const [choice, setSize] = useState(storedPageSize);
  const [fitted, setFitted] = useState(PAGE_SIZE);
  const [list, fitRef] = useState(null);
  const fitting = choice === FIT;
  const pageSize = fitting ? fitted : choice;
  const key = `${resetKey}|${pageSize}`;
  const [state, setState] = useState({ key, page: 1 });
  const [total, setTotal] = useState();
  const page = state.key === key ? state.page : 1;
  const last = Math.max(1, Math.ceil((total ?? 0) / pageSize));

  useEffect(() => {
    if (total !== undefined && page > last) setState({ key, page: last });
  }, [total, page, last, key]);

  // Read by the rows' observer: turning the page doesn't start it anew
  const onFirst = useRef(true);
  useEffect(() => {
    onFirst.current = page === 1;
  }, [page]);

  // Measured again when the window changes size, and when other rows come in
  // on the first page (a later one keeps its size: another starts at page 1)
  useEffect(() => {
    if (!fitting || !list) return undefined;
    const scroller = list.closest('.overflow-auto') ?? document.documentElement;
    let timer;
    // Once found too many, not tried again: rows differ in height
    let most = Infinity;
    let screen = '';
    const measure = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // With its scrollbar, which comes and goes with the rows
        const now = `${scroller.offsetWidth}x${scroller.offsetHeight}`;
        if (now !== screen) most = Infinity;
        else if (!onFirst.current) return;
        const fit = rowsThatFit(list);
        if (!fit) return;
        screen = now;
        if (fit.full) most = Math.min(most, fit.size);
        setFitted(Math.min(most, fit.size));
      }, 50);
    };
    measure();
    const rows = new MutationObserver(measure);
    rows.observe(list, { childList: true });
    // The scroll area (or the window) growing or shrinking
    const area = new ResizeObserver(measure);
    area.observe(scroller);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(timer);
      rows.disconnect();
      area.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [fitting, list, resetKey]);

  const setPageSize = (size) => {
    setSize(size);
    try {
      localStorage.setItem(STORAGE_KEY, String(size));
    } catch {
      // Not remembered, still used
    }
  };

  return { page, setPage: (next) => setState({ key, page: next }), pageSize, setPageSize, onTotal: setTotal, fitting, fitRef };
}

/**
 * A page of a list that's already loaded whole (short lists the API sends
 * in one go): the rows to show, plus what <Pagination> needs.
 */
export function usePagedItems(items, resetKey = '') {
  const { page, setPage, pageSize, setPageSize, onTotal, fitting, fitRef } = usePage(resetKey);
  const total = items?.length ?? 0;

  useEffect(() => {
    if (items) onTotal(total);
  }, [items, total, onTotal]);

  const start = (page - 1) * pageSize;
  return { items: (items ?? []).slice(start, start + pageSize), page, setPage, pageSize, setPageSize, total, fitting, fitRef };
}
