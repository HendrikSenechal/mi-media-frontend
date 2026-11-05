import { useEffect, useRef, useState } from 'react';
import { Check, Search } from 'lucide-react';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent py-2 pl-9 pr-3 outline-none transition focus:border-gold-300';

/**
 * A search bar with its list right below it, always open: the items are
 * rendered by `renderItem`, the chosen one (`selectedKey`) is ticked. Arrow
 * keys move through the list and Enter picks. `heading` names the list,
 * `empty` shows when nothing matches.
 */
export default function PickList({ id, label, search, onSearch, placeholder, items, itemKey, selectedKey, onPick, renderItem, heading, empty, loading }) {
  const [active, setActive] = useState(0);
  const listRef = useRef(null);

  // Back to the top when the matches change
  useEffect(() => setActive(0), [search]);
  // The highlighted item stays in view
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const onKeyDown = (e) => {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && items.length) {
      e.preventDefault();
      setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[active]) onPick(items[active]);
    }
  };

  const listId = `${id}-list`;
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
        <input
          id={id}
          type="search"
          role="combobox"
          aria-label={label}
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={items[active] ? `${listId}-${itemKey(items[active])}` : undefined}
          autoComplete="off"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className={inputClass}
        />
      </div>
      <ul ref={listRef} id={listId} role="listbox" aria-label={label} className="h-72 overflow-y-auto rounded-lg border border-neutral-200 py-1 admin-dark:border-neutral-700">
        {heading && <li className="px-3 pt-1 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">{heading}</li>}
        {loading && !items.length && <li className="px-3 py-2 text-sm text-neutral-500">…</li>}
        {!loading && !items.length && <li className="px-3 py-2 text-sm text-neutral-500">{empty}</li>}
        {items.map((item, i) => {
          const chosen = itemKey(item) === selectedKey;
          return (
            <li
              key={itemKey(item)}
              id={`${listId}-${itemKey(item)}`}
              data-index={i}
              role="option"
              aria-selected={chosen}
              onMouseEnter={() => setActive(i)}
              onClick={() => onPick(item)}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2 text-sm ${i === active ? 'bg-neutral-100 admin-dark:bg-white/10' : ''} ${chosen ? 'font-semibold' : ''}`}
            >
              <span className="min-w-0 flex-1">{renderItem(item)}</span>
              {chosen && <Check className="size-4 shrink-0 text-gold-200" />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
