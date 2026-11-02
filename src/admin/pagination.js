import { useEffect, useState } from 'react';

// Long lists in the webapp, a page at a time: the API sends one page and the
// total (?page=2&limit=20)

export const PAGE_SIZE = 20;
export const PAGE_SIZES = [5, 10, 15, 20, 50, 100];

// The chosen size, remembered in this browser for every list
const STORAGE_KEY = 'admin.pageSize';

function storedPageSize() {
  try {
    const size = Number(localStorage.getItem(STORAGE_KEY));
    return PAGE_SIZES.includes(size) ? size : PAGE_SIZE;
  } catch {
    return PAGE_SIZE;
  }
}

/**
 * The page to ask for and its size. A new `resetKey` (the search and
 * filters) or size starts again at page 1. Hand each answer's total to
 * `onTotal`: a page past the end (after a delete, say) then moves to the
 * last one.
 */
export function usePage(resetKey) {
  const [pageSize, setSize] = useState(storedPageSize);
  const key = `${resetKey}|${pageSize}`;
  const [state, setState] = useState({ key, page: 1 });
  const [total, setTotal] = useState();
  const page = state.key === key ? state.page : 1;
  const last = Math.max(1, Math.ceil((total ?? 0) / pageSize));

  useEffect(() => {
    if (total !== undefined && page > last) setState({ key, page: last });
  }, [total, page, last, key]);

  const setPageSize = (size) => {
    setSize(size);
    try {
      localStorage.setItem(STORAGE_KEY, String(size));
    } catch {
      // Not remembered, still used
    }
  };

  return { page, setPage: (next) => setState({ key, page: next }), pageSize, setPageSize, onTotal: setTotal };
}
