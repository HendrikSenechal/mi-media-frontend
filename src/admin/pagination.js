import { useState } from 'react';

// Long lists in the webapp, a page at a time (in the browser: the API sends them whole)

export const PAGE_SIZE = 20;

/**
 * One page of `items`. A new `resetKey` (the search and filters) starts again
 * at page 1; a page past the end (after a delete, say) shows the last one.
 */
export function usePagination(items, resetKey, pageSize = PAGE_SIZE) {
  const [state, setState] = useState({ key: resetKey, page: 1 });
  const total = items?.length ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(state.key === resetKey ? state.page : 1, pageCount);
  return {
    pageItems: items?.slice((page - 1) * pageSize, page * pageSize) ?? [],
    page,
    pageCount,
    pageSize,
    total,
    setPage: (next) => setState({ key: resetKey, page: next }),
  };
}
