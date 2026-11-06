import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarRange, Check, ChevronDown, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { useFiscalYear, useFiscalYears } from '../fiscal-year.js';

/** Four small blocks: the year's quarters, filled when closed. */
function QuarterBlocks({ quarters }) {
  return (
    <span className="flex gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4].map((quarter) => (
        <span
          key={quarter}
          className={`h-2.5 w-1.5 rounded-[2px] ${quarters?.find((q) => q.quarter === quarter)?.closed ? 'bg-gold-300' : 'border border-neutral-300 admin-dark:border-neutral-600'}`}
        />
      ))}
    </span>
  );
}

/**
 * The top bar's fiscal year: which one the dashboard, the costs and the
 * commissions show, with its quarters (closed ones filled).
 */
export default function FiscalYearPicker() {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const [year, setYear] = useFiscalYear();
  const { data: years } = useFiscalYears();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close on a click outside it or with Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // The years with something booked, and the one picked even when empty
  const list = years ?? [];
  const shown = list.some((y) => y.year === year) ? list : [...list, { year, quarters: [], closed: false }].sort((a, b) => b.year - a.year);
  const selected = shown.find((y) => y.year === year);

  const pick = (value) => {
    setYear(value);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={t('fiscal.yearLabel', { year })}
        title={t('fiscal.yearLabel', { year })}
        className="flex h-9 cursor-pointer items-center gap-2 rounded-full border border-neutral-200 px-3 text-sm font-semibold transition hover:bg-neutral-100 admin-dark:border-neutral-700 admin-dark:hover:bg-white/10"
      >
        {selected?.closed ? <Lock className="size-4 text-neutral-500 admin-dark:text-neutral-400" /> : <CalendarRange className="size-4 text-neutral-500 admin-dark:text-neutral-400" />}
        <span className="hidden text-neutral-500 sm:inline admin-dark:text-neutral-400">{t('fiscal.year')}</span>
        <span className="tabular-nums">{year}</span>
        <span className="hidden sm:flex">
          <QuarterBlocks quarters={selected?.quarters} />
        </span>
        <ChevronDown className={`size-4 text-neutral-500 transition admin-dark:text-neutral-400 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="admin-menu-in absolute right-0 z-40 mt-2 w-72 origin-top-right overflow-hidden rounded-card border border-neutral-200 bg-white shadow-xl shadow-black/10 admin-dark:border-neutral-700 admin-dark:bg-neutral-800">
          <p className="px-4 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">{t('fiscal.years')}</p>
          <ul className="max-h-72 overflow-y-auto p-1.5">
            {shown.map((item) => (
              <li key={item.year}>
                <button
                  type="button"
                  onClick={() => pick(item.year)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-item px-3 py-2 text-sm transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 ${item.year === year ? 'font-semibold' : ''}`}
                >
                  <span className="tabular-nums">{item.year}</span>
                  <QuarterBlocks quarters={item.quarters} />
                  <span className="flex-1 whitespace-nowrap text-left text-xs text-neutral-500 admin-dark:text-neutral-400">
                    {item.closed ? t('fiscal.closed') : t('fiscal.closedCount', { count: item.quarters.filter((q) => q.closed).length })}
                  </span>
                  {item.year === year && <Check className="size-4 text-gold-200" />}
                </button>
              </li>
            ))}
          </ul>
          <div className="border-t border-neutral-100 p-1.5 admin-dark:border-neutral-700">
            <Link
              to={adminPath('/boekjaren')}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-item px-3 py-2 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
            >
              <Lock className="size-4 text-neutral-500 admin-dark:text-neutral-400" />
              {t('fiscal.manage')}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
