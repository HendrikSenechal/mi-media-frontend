import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { PAGE_SIZE, PAGE_SIZES } from '../pagination.js';

/** "20 per pagina": how many rows a list shows at a time. */
export function PageSizeSelect({ pageSize, setPageSize }) {
  const { t } = useTranslation(ADMIN_NS);
  return (
    <select
      value={pageSize}
      onChange={(e) => setPageSize(Number(e.target.value))}
      aria-label={t('pagination.pageSize')}
      className="h-8.5 cursor-pointer rounded-full border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-1.5 text-sm outline-none transition focus:border-gold-300"
    >
      {PAGE_SIZES.map((size) => (
        <option key={size} value={size} className="bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white">
          {t('pagination.perPage', { count: size })}
        </option>
      ))}
    </select>
  );
}

// The page numbers to show: the first, the last and two around the current
// one, with null where pages are left out
function pageNumbers(page, pageCount) {
  const shown = [...new Set([1, page - 1, page, page + 1, pageCount])].filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b);
  return shown.flatMap((n, i) => (i > 0 && n - shown[i - 1] > 1 ? [null, n] : [n]));
}

const buttonClass =
  'flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-full px-2 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent';

/** Pagination under a list in a card, above a thin line; nothing for a single page. */
export function ListPager({ className = 'px-3 py-3', ...pager }) {
  if (pager.total <= pager.pageSize) return null;
  return (
    <div className={`border-t border-neutral-100 admin-dark:border-white/5 ${className}`}>
      <Pagination {...pager} />
    </div>
  );
}

/** "21–40 van 57" with previous, page numbers and next; nothing for a single page. */
export default function Pagination({ page, total, setPage, pageSize = PAGE_SIZE }) {
  const { t } = useTranslation(ADMIN_NS);
  const pageCount = Math.ceil(total / pageSize);
  if (pageCount <= 1) return null;

  const go = (next, e) => {
    setPage(next);
    // Back to the top of the list's scroll area
    e.currentTarget.closest('.overflow-auto')?.scrollTo({ top: 0 });
  };

  return (
    <nav aria-label={t('pagination.label')} className="flex flex-wrap items-center justify-between gap-3 px-2">
      <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">
        {t('pagination.range', { from: (page - 1) * pageSize + 1, to: Math.min(page * pageSize, total), total })}
      </p>
      <div className="flex items-center gap-1">
        <button type="button" onClick={(e) => go(page - 1, e)} disabled={page === 1} aria-label={t('pagination.previous')} className={buttonClass}>
          <ChevronLeft className="size-4" />
        </button>
        {pageNumbers(page, pageCount).map((n, i) =>
          n === null ? (
            <span key={`gap-${i}`} className="px-1 text-sm text-neutral-400">…</span>
          ) : (
            <button
              key={n}
              type="button"
              onClick={(e) => go(n, e)}
              aria-current={n === page ? 'page' : undefined}
              className={`${buttonClass} ${n === page ? 'bg-neutral-900 text-white hover:bg-neutral-900 admin-dark:bg-white admin-dark:text-neutral-900 admin-dark:hover:bg-white' : ''}`}
            >
              {n}
            </button>
          ),
        )}
        <button type="button" onClick={(e) => go(page + 1, e)} disabled={page === pageCount} aria-label={t('pagination.next')} className={buttonClass}>
          <ChevronRight className="size-4" />
        </button>
      </div>
    </nav>
  );
}
