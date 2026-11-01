import { useEffect, useState } from 'react';

// Long lists in the webapp, a page at a time: the API sends one page and the
// total (?page=2&limit=20)

export const PAGE_SIZE = 20;

/**
 * The page to ask for. A new `resetKey` (the search and filters) starts again
 * at page 1. Hand each answer's total to `onTotal`: a page past the end
 * (after a delete, say) then moves to the last one.
 */
export function usePage(resetKey) {
  const [state, setState] = useState({ key: resetKey, page: 1 });
  const [total, setTotal] = useState();
  const page = state.key === resetKey ? state.page : 1;
  const last = Math.max(1, Math.ceil((total ?? 0) / PAGE_SIZE));

  useEffect(() => {
    if (total !== undefined && page > last) setState({ key: resetKey, page: last });
  }, [total, page, last, resetKey]);

  return { page, setPage: (next) => setState({ key: resetKey, page: next }), onTotal: setTotal };
}
