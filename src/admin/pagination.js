import { useEffect, useState } from 'react';

// Long lists in the webapp, a page at a time: the API sends one page and the
// total (?page=2&limit=20)

export const PAGE_SIZE = 20;
export const PAGE_SIZES = [5, 10, 15, 20, 50, 100];
// As many rows as fit on the screen, without scrolling
export const FIT = 'fit';
// Room kept under the list: the page numbers and the page's padding
const ROOM_BELOW = 88;

// The chosen size, remembered in this browser for every list
const STORAGE_KEY = 'admin.pageSize';

function storedPageSize() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === FIT) return FIT;
    const size = Number(stored);
    return PAGE_SIZES.includes(size) ? size : PAGE_SIZE;
  } catch {
    return PAGE_SIZE;
  }
}

/**
 * How many of `list`'s rows fit between its top and the bottom of the
 * screen (the scroll area), whole rows of a grid included; null until it
 * has a row to measure.
 */
function rowsThatFit(list) {
  const rows = [...list.children];
  if (!rows.length) return null;
  const scroller = list.closest('.overflow-auto');
  const area = scroller ? scroller.getBoundingClientRect() : { top: 0 };
  const height = scroller ? scroller.clientHeight : window.innerHeight;
  const scrolled = scroller ? scroller.scrollTop : window.scrollY;
  const top = list.getBoundingClientRect().top - area.top + scrolled;
  const first = rows[0].getBoundingClientRect();
  // A grid: several side by side; the step is from one line to the next
  const perLine = rows.filter((row) => Math.abs(row.getBoundingClientRect().top - first.top) < 2).length;
  const next = rows.find((row) => row.getBoundingClientRect().top > first.top + 2);
  const step = next ? next.getBoundingClientRect().top - first.top : first.height + 4;
  const lines = Math.max(1, Math.floor((height - top - ROOM_BELOW) / step));
  return lines * perLine;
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

  // Measured again when the window changes size or other rows come in
  useEffect(() => {
    if (!fitting || !list) return undefined;
    let timer;
    const measure = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const size = rowsThatFit(list);
        if (size) setFitted(size);
      }, 50);
    };
    measure();
    const rows = new MutationObserver(measure);
    rows.observe(list, { childList: true });
    // The scroll area (or the window) growing or shrinking
    const area = new ResizeObserver(measure);
    area.observe(list.closest('.overflow-auto') ?? document.documentElement);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(timer);
      rows.disconnect();
      area.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [fitting, list]);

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
