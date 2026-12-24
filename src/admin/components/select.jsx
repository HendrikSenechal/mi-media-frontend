import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

// The button, as a form field (full width, like the inputs) or as a round
// filter in a toolbar
const BUTTON_LOOKS = {
  field:
    'w-full rounded-lg px-3 py-2 disabled:cursor-not-allowed disabled:bg-neutral-100 admin-dark:disabled:bg-neutral-900',
  pill: 'h-8.5 rounded-full px-3 py-1.5 text-sm',
};

/**
 * A dropdown in the style of the webapp, instead of the browser's own list.
 * `options`: [{ value, label }]; `onChange` gets the chosen value (as it is
 * in `options`, so a number stays a number). Works with the keyboard: the
 * arrows, Home and End, Enter or Space to choose, Escape to close, and a
 * letter jumps to the next option starting with it.
 */
export default function Select({ id, value, onChange, options, look = 'field', disabled = false, className = '', ...aria }) {
  const [open, setOpen] = useState(false);
  // The option the keyboard is on while open
  const [active, setActive] = useState(0);
  // Opens upwards when there's no room below
  const [up, setUp] = useState(false);
  const ref = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = options[selectedIndex];

  // Close on a click outside it
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (event) => {
      if (!ref.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  // Wider than its button and at the edge of the screen: it grows to the left
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!open || !list) return;
    const box = buttonRef.current.getBoundingClientRect();
    if (box.left + list.offsetWidth > window.innerWidth - 24 && box.right - list.offsetWidth > 8) {
      list.style.left = 'auto';
      list.style.right = '0';
    }
  }, [open]);

  // Keep the active option in view
  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const show = () => {
    const box = buttonRef.current?.getBoundingClientRect();
    setUp(Boolean(box) && window.innerHeight - box.bottom < 300 && box.top > window.innerHeight - box.bottom);
    setActive(Math.max(selectedIndex, 0));
    setOpen(true);
  };

  const choose = (index) => {
    const option = options[index];
    setOpen(false);
    buttonRef.current?.focus();
    if (option && option.value !== value) onChange(option.value);
  };

  const onKeyDown = (event) => {
    if (disabled) return;
    const last = options.length - 1;
    const keys = {
      ArrowDown: () => (open ? setActive((index) => Math.min(index + 1, last)) : show()),
      ArrowUp: () => (open ? setActive((index) => Math.max(index - 1, 0)) : show()),
      Home: () => open && setActive(0),
      End: () => open && setActive(last),
      Enter: () => (open ? choose(active) : show()),
      ' ': () => (open ? choose(active) : show()),
      Escape: () => open && setOpen(false),
      Tab: () => open && setOpen(false),
    };
    if (keys[event.key]) {
      if (event.key !== 'Tab') event.preventDefault();
      keys[event.key]();
      return;
    }
    // A letter: the next option starting with it
    if (event.key.length === 1 && /\S/.test(event.key)) {
      const letter = event.key.toLowerCase();
      const from = open ? active : selectedIndex;
      for (let step = 1; step <= options.length; step++) {
        const index = (from + step + options.length) % options.length;
        if (String(options[index].label).toLowerCase().startsWith(letter)) {
          if (open) setActive(index);
          else if (options[index].value !== value) onChange(options[index].value);
          break;
        }
      }
    }
  };

  return (
    <div ref={ref} className={`relative ${look === 'field' ? 'w-full' : ''} ${className}`}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 border border-neutral-300 bg-white text-left outline-none transition focus:border-gold-300 admin-dark:border-neutral-600 admin-dark:bg-neutral-800 ${open ? 'border-gold-300 admin-dark:border-gold-300' : 'hover:border-neutral-400 admin-dark:hover:border-neutral-500'} ${BUTTON_LOOKS[look]}`}
        {...aria}
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown className={`size-4 shrink-0 text-neutral-500 transition-transform admin-dark:text-neutral-400 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-labelledby={id}
          className={`admin-menu-in absolute left-0 z-40 max-h-96 w-max min-w-full max-w-[calc(100vw-2rem)] overflow-y-auto rounded-card border border-neutral-200 bg-white p-1.5 text-sm shadow-xl shadow-black/10 admin-dark:border-neutral-700 admin-dark:bg-neutral-800 ${up ? 'bottom-full mb-2 origin-bottom' : 'top-full mt-2 origin-top'}`}
        >
          {options.map((option, index) => {
            const isSelected = index === selectedIndex;
            return (
              <li
                key={String(option.value)}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(index)}
                className={`flex cursor-pointer items-center justify-between gap-4 rounded-item px-3 py-2 transition-colors ${index === active ? 'bg-neutral-100 admin-dark:bg-white/10' : ''} ${isSelected ? 'font-semibold' : ''}`}
              >
                <span className="whitespace-nowrap">{option.label}</span>
                {isSelected ? <Check className="size-4 shrink-0 text-gold-200" /> : <span className="size-4 shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
