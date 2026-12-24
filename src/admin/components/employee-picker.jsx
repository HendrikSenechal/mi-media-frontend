import { useEffect, useRef, useState } from 'react';
import { Search, User, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-2 pl-9 pr-3 outline-none transition focus:border-gold-300';

const fullName = (employee) => `${employee.name} ${employee.lastname}`.trim();

// "Lotte" finds "Lotte Peeters" and "lot pee" too: every word in the name
const matches = (employee, query) => {
  const name = fullName(employee).toLocaleLowerCase();
  return query
    .toLocaleLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => name.includes(word));
};

/**
 * Who does a job, picked by searching the team (like the location search).
 * `value` is an employee id ('' for nobody), `onChange` gets the new one;
 * With the job's `type`, who does that kind of work comes first, by rank.
 * `disabled` shows who's on it without changing it.
 */
export default function EmployeePicker({ id, value, onChange, employees = [], type = null, disabled = false }) {
  const { t } = useTranslation(ADMIN_NS);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const chosen = employees.find((employee) => String(employee.id) === String(value));
  // Who does this kind of work first, by rank
  const rankOf = (employee) => employee.ranks?.[type] ?? null;
  const found = employees.filter((employee) => matches(employee, query)).sort((a, b) => (rankOf(a) ?? Infinity) - (rankOf(b) ?? Infinity) || 0);

  // Closes on a click elsewhere
  useEffect(() => {
    const onDown = (e) => {
      if (!boxRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const choose = (employee) => {
    onChange(employee ? String(employee.id) : '');
    setQuery('');
    setOpen(false);
  };

  if (chosen || (disabled && !chosen)) {
    return (
      <div className={`flex items-center gap-2 rounded-lg border border-neutral-300 admin-dark:border-neutral-600 px-3 py-2 ${disabled ? 'opacity-60' : ''}`}>
        <User className={`size-4 shrink-0 ${chosen ? 'text-gold-300' : 'text-neutral-400'}`} />
        <span className="min-w-0 flex-1 truncate">{chosen ? fullName(chosen) : t('commissions.noEmployeeYet')}</span>
        {chosen && !disabled && (
          <button
            type="button"
            onClick={() => {
              choose(null);
              // Straight on to someone else
              setTimeout(() => inputRef.current?.focus(), 0);
            }}
            aria-label={t('commissions.clearEmployee')}
            title={t('commissions.clearEmployee')}
            className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 admin-dark:hover:bg-white/10 admin-dark:hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    );
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, found.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && open && found[active]) {
      e.preventDefault();
      choose(found[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={boxRef} className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder={t('commissions.findEmployee')}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        className={inputClass}
      />
      {open && (
        <ul id={`${id}-list`} role="listbox" className="absolute z-20 mt-1 max-h-64 w-max min-w-full max-w-72 overflow-y-auto rounded-lg border border-neutral-200 bg-white py-1 shadow-lg admin-dark:border-neutral-700 admin-dark:bg-neutral-800">
          {found.length === 0 && <li className="px-3 py-2 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('commissions.noEmployeeFound')}</li>}
          {found.map((employee, i) => (
            <li key={employee.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(employee)}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full cursor-pointer items-start gap-2 px-3 py-2 text-left text-sm ${i === active ? 'bg-neutral-100 admin-dark:bg-white/10' : ''}`}
              >
                <User className="mt-0.5 size-4 shrink-0 text-neutral-400" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{fullName(employee)}</span>
                  <span className="block text-xs text-neutral-500 admin-dark:text-neutral-400">{rankOf(employee) ? t('commissions.rankInType', { rank: rankOf(employee), type: t(`commissions.assignmentTypes.${type}`) }) : t(`roles.${employee.role}`)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
