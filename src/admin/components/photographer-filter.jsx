import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';

const fullName = (employee) => `${employee.name} ${employee.lastname}`.trim();

// "jul" finds "Julie Pierens", "jul pie" too: every word in the name
const matches = (employee, query) => {
  const name = fullName(employee).toLocaleLowerCase();
  return query
    .toLocaleLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => name.includes(word));
};

/**
 * A small search bar to filter on photographers: type a name, pick them and
 * they're added as a chip in their calendar colour (× takes them off).
 * `value` is a list of employee ids, `onChange` gets the new list;
 * `colourOf(id)` gives a person's colour.
 */
export default function PhotographerFilter({ value = [], onChange, employees = [], colourOf }) {
  const { t } = useTranslation(ADMIN_NS);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef(null);
  const chosen = value.map((id) => employees.find((employee) => employee.id === id)).filter(Boolean);
  const found = employees.filter((employee) => !value.includes(employee.id) && matches(employee, query));

  // Closes on a click elsewhere
  useEffect(() => {
    const onDown = (e) => {
      if (!boxRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const add = (employee) => {
    onChange([...value, employee.id]);
    setQuery('');
    setActive(0);
  };
  const remove = (id) => onChange(value.filter((other) => other !== id));

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, found.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && found[active]) add(found[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Backspace' && !query && value.length) {
      remove(value[value.length - 1]);
    }
  };

  return (
    <div ref={boxRef} className="relative flex flex-wrap items-center gap-1.5">
      {chosen.map((employee) => (
        <span key={employee.id} className="flex items-center gap-1.5 rounded-full border border-neutral-200 py-1 pl-2.5 pr-1 text-sm font-medium admin-dark:border-neutral-700">
          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: colourOf?.(employee.id) }} aria-hidden="true" />
          {fullName(employee)}
          <button
            type="button"
            onClick={() => remove(employee.id)}
            aria-label={t('commissions.photographerFilter.remove', { name: fullName(employee) })}
            title={t('commissions.photographerFilter.remove', { name: fullName(employee) })}
            className="cursor-pointer rounded-full p-0.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 admin-dark:hover:bg-white/10 admin-dark:hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        </span>
      ))}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={t('commissions.photographerFilter.placeholder')}
          aria-label={t('commissions.photographerFilter.placeholder')}
          aria-expanded={open}
          role="combobox"
          className="w-52 rounded-full border border-neutral-300 bg-transparent py-1.5 pl-9 pr-3 text-sm outline-none transition focus:border-gold-300 admin-dark:border-neutral-600"
        />
        {open && (
          <ul
            role="listbox"
            className="admin-menu-in absolute left-0 top-full z-40 mt-2 max-h-72 w-60 origin-top overflow-y-auto rounded-card border border-neutral-200 bg-white p-1.5 text-sm shadow-xl shadow-black/10 admin-dark:border-neutral-700 admin-dark:bg-neutral-800"
          >
            {found.length ? (
              found.map((employee, i) => (
                <li key={employee.id} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => add(employee)}
                    className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left transition ${i === active ? 'bg-neutral-100 admin-dark:bg-white/10' : ''}`}
                  >
                    <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: colourOf?.(employee.id) }} aria-hidden="true" />
                    <span className="truncate">{fullName(employee)}</span>
                  </button>
                </li>
              ))
            ) : (
              <li className="px-3 py-2 text-neutral-500 admin-dark:text-neutral-400">{t('commissions.photographerFilter.none')}</li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
