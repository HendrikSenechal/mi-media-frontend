import { useState } from 'react';
import useSWR from 'swr';
import useSWRMutation from 'swr/mutation';
import { Plus, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import Loader from '../components/loader.jsx';
import ErrorMessage from '../components/error-message.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useConfirm } from '../contexts/confirm.js';

const STATUS_FILTERS = [
  { value: 'all', labelKey: 'list.statusAll' },
  { value: 'todo', labelKey: 'list.todo' },
  { value: 'done', labelKey: 'list.done' },
];

const SORTS = {
  oldest: { labelKey: 'list.sortOldest', compare: (a, b) => a.id - b.id },
  newest: { labelKey: 'list.sortNewest', compare: (a, b) => b.id - a.id },
  az: { labelKey: 'list.sortAz', compare: (a, b) => a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' }) },
  za: { labelKey: 'list.sortZa', compare: (a, b) => b.name.localeCompare(a.name, 'nl', { sensitivity: 'base' }) },
};

const DEFAULT_FILTERS = { search: '', status: 'all', sort: 'oldest' };

function ListItem({ item, onToggle, onRemove }) {
  const { t } = useTranslation(ADMIN_NS);

  return (
    <li className="group flex items-center gap-3 rounded-lg px-2 py-3 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5">
      <label className="flex flex-1 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={item.checked}
          onChange={() => onToggle(item)}
          className="size-5 cursor-pointer accent-gold-300"
        />
        <span className={item.checked ? 'text-neutral-400 line-through' : ''}>{item.name}</span>
      </label>
      <button
        type="button"
        onClick={() => onRemove(item)}
        title={t('list.remove')}
        aria-label={t('list.removeItem', { name: item.name })}
        className="cursor-pointer rounded-full p-1 text-neutral-300 transition hover:bg-red-50 admin-dark:hover:bg-red-950/40 hover:text-red-500 focus:text-red-500"
      >
        <X className="size-4" />
      </button>
    </li>
  );
}

function FilterCard({ filters, setFilters, shown, total }) {
  const { t } = useTranslation(ADMIN_NS);
  const update = (field) => (e) => setFilters((f) => ({ ...f, [field]: e.target.value }));
  const isFiltered = filters.search || filters.status !== DEFAULT_FILTERS.status || filters.sort !== DEFAULT_FILTERS.sort;

  return (
    <aside className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm lg:sticky lg:top-20">
      <h2 className="mb-4 text-lg font-bold">{t('list.filterTitle')}</h2>

      <div className="relative mb-5">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400" />
        <input
          type="search"
          value={filters.search}
          onChange={update('search')}
          placeholder={t('list.searchPlaceholder')}
          aria-label={t('list.searchLabel')}
          className="w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 py-2 pr-3 pl-9 outline-none transition focus:border-gold-300"
        />
      </div>

      <fieldset className="mb-5">
        <legend className="mb-2 text-sm font-semibold">{t('list.status')}</legend>
        <div className="flex rounded-lg bg-neutral-100 admin-dark:bg-neutral-900 p-1">
          {STATUS_FILTERS.map(({ value, labelKey }) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilters((f) => ({ ...f, status: value }))}
              aria-pressed={filters.status === value}
              className={`flex-1 cursor-pointer rounded-md px-2 py-1.5 text-sm font-medium transition ${
                filters.status === value ? 'bg-white admin-dark:bg-neutral-800 text-neutral-900 admin-dark:text-neutral-100 shadow-sm' : 'text-neutral-500 admin-dark:text-neutral-400 hover:text-neutral-900 admin-dark:hover:text-white'
              }`}
            >
              {t(labelKey)}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="mb-5 block">
        <span className="mb-2 block text-sm font-semibold">{t('list.sort')}</span>
        <select
          value={filters.sort}
          onChange={update('sort')}
          className="w-full cursor-pointer rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-2 outline-none transition focus:border-gold-300"
        >
          {Object.entries(SORTS).map(([value, { labelKey }]) => (
            <option key={value} value={value}>{t(labelKey)}</option>
          ))}
        </select>
      </label>

      <div className="flex items-center justify-between border-t border-neutral-100 admin-dark:border-neutral-700 pt-4 text-sm text-neutral-500 admin-dark:text-neutral-400">
        <span>{t('list.shown', { shown, total })}</span>
        {isFiltered && (
          <button
            type="button"
            onClick={() => setFilters(DEFAULT_FILTERS)}
            className="cursor-pointer font-medium text-gold-300 transition hover:text-gold-500"
          >
            {t('list.clearFilters')}
          </button>
        )}
      </div>
    </aside>
  );
}

export default function ListPage() {
  const { t } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const [name, setName] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const { data: items = [], error, isLoading, mutate } = useSWR('checklist', api.getById);
  const { trigger: addItem, isMutating: adding, error: addError } = useSWRMutation('checklist', api.post);
  const { trigger: updateItem, error: updateError } = useSWRMutation('checklist', api.patch);
  const { trigger: removeItem, error: removeError } = useSWRMutation('checklist', api.deleteById);

  // The full lists: counts and "Alles wissen" always apply to everything
  const todo = items.filter((i) => !i.checked);
  const done = items.filter((i) => i.checked);

  // What's on screen after search, status filter and sorting
  const query = filters.search.trim().toLowerCase();
  const matches = (i) => !query || i.name.toLowerCase().includes(query);
  const sortBy = SORTS[filters.sort].compare;
  const showTodo = filters.status !== 'done';
  const showDone = filters.status !== 'todo';
  const visibleTodo = showTodo ? todo.filter(matches).sort(sortBy) : [];
  const visibleDone = showDone ? done.filter(matches).sort(sortBy) : [];

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    try {
      await addItem({ name: trimmed });
      setName('');
    } catch {
      // shown through addError
    }
  };

  // Update the list right away; on an error, reload what's really saved
  const optimistic = async (nextItems, request) => {
    mutate(nextItems, { revalidate: false });

    try {
      await request();
    } catch {
      mutate();
    }
  };

  const handleToggle = (item) => optimistic(
    items.map((i) => (i.id === item.id ? { ...i, checked: !i.checked } : i)),
    () => updateItem({ id: item.id, checked: !item.checked }),
  );

  const handleRemove = (item) => optimistic(
    items.filter((i) => i.id !== item.id),
    () => removeItem(item.id),
  );

  const handleClearDone = async () => {
    if (!(await confirm({ message: t('list.clearConfirm', { count: done.length }), confirmLabel: t('common.delete') }))) return;

    optimistic(todo, () => removeItem('checked'));
  };

  const emptyText = (key) => t(query ? 'list.noResults' : key);

  return (
    <div className="p-6">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {showTodo && (
            <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm md:p-8">
              <div className="mb-6 flex items-baseline justify-between gap-4">
                <h1 className="text-2xl font-bold">{t('list.todo')}</h1>
                {!isLoading && <span className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('list.openCount', { count: todo.length })}</span>}
              </div>

              <form onSubmit={handleAdd} className="mb-4 flex gap-2">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('list.addPlaceholder')}
                  maxLength={255}
                  disabled={adding}
                  aria-label={t('list.nameLabel')}
                  className="min-w-0 flex-1 rounded-lg border border-neutral-300 admin-dark:border-neutral-600 px-3 py-2 outline-none transition focus:border-gold-300 disabled:bg-neutral-100 admin-dark:disabled:bg-neutral-900"
                />
                <button
                  type="submit"
                  disabled={adding || !name.trim()}
                  className="flex cursor-pointer items-center gap-1 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="size-4" />
                  {t('list.add')}
                </button>
              </form>

              <div className="mb-2 flex flex-col gap-2">
                <ErrorMessage error={error || addError || updateError || removeError} />
              </div>

              {isLoading ? (
                <Loader />
              ) : visibleTodo.length === 0 ? (
                <p className="py-6 text-center text-neutral-500 admin-dark:text-neutral-400">{emptyText('list.nothingTodo')}</p>
              ) : (
                <ul data-list="todo" className="divide-y divide-neutral-100 admin-dark:divide-neutral-700">
                  {visibleTodo.map((item) => (
                    <ListItem key={item.id} item={item} onToggle={handleToggle} onRemove={handleRemove} />
                  ))}
                </ul>
              )}
            </section>
          )}

          {showDone && done.length > 0 && (
            <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm md:p-8">
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 className="text-xl font-bold">{t('list.done')} <span className="text-base font-normal text-neutral-500 admin-dark:text-neutral-400">({done.length})</span></h2>
                <button
                  type="button"
                  onClick={handleClearDone}
                  className="cursor-pointer rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium text-neutral-600 admin-dark:text-neutral-300 transition hover:border-red-200 admin-dark:hover:border-red-900 hover:bg-red-50 admin-dark:hover:bg-red-950/40 hover:text-red-600 admin-dark:hover:text-red-400"
                >
                  {t('list.clearAll')}
                </button>
              </div>

              {visibleDone.length === 0 ? (
                <p className="py-6 text-center text-neutral-500 admin-dark:text-neutral-400">{emptyText('list.nothingDone')}</p>
              ) : (
                <ul data-list="done" className="divide-y divide-neutral-100 admin-dark:divide-neutral-700">
                  {visibleDone.map((item) => (
                    <ListItem key={item.id} item={item} onToggle={handleToggle} onRemove={handleRemove} />
                  ))}
                </ul>
              )}
            </section>
          )}

          {!showTodo && done.length === 0 && !isLoading && (
            <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 text-center text-neutral-500 admin-dark:text-neutral-400 shadow-sm md:p-8">{t('list.nothingDone')}</section>
          )}
        </div>

        <FilterCard
          filters={filters}
          setFilters={setFilters}
          shown={visibleTodo.length + visibleDone.length}
          total={items.length}
        />
      </div>
    </div>
  );
}
