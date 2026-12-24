import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { ArrowRightLeft, CalendarDays, ChevronsLeft, ChevronsRight, Plus, Search } from 'lucide-react';
import { Button, Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import PhotographerFilter from '../components/photographer-filter.jsx';
import SideScroller from '../components/side-scroller.jsx';
import { photographerColours } from '../calendar.js';
import { ASSIGNMENT_TYPE_ICONS, canMoveTo, COMMISSION_STATUSES, formatMoney, formatSpan, revenueOf, statusClass } from '../commissions.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { revealItem } from '../side-scroll.js';

// From left to right; what fell through stands at the end, folded at first
const LOST = ['declined', 'cancelled'];
const COLUMNS = [...COMMISSION_STATUSES.filter((status) => !LOST.includes(status)), ...LOST];
// Over with: the latest first. The others: what comes first on top
const PAST = ['done', ...LOST];
// "€ 3.280": a column's total, without cents to fit its header
const wholeEuros = (amount, lang) => new Intl.NumberFormat(lang === 'en' ? 'en-BE' : 'nl-BE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(amount);
// How many cards a column shows at first, and adds each time
const STEP = 25;

// Which columns are folded, remembered in this browser
const FOLDED_KEY = 'admin-board-folded';
function readFolded() {
  try {
    const folded = JSON.parse(localStorage.getItem(FOLDED_KEY));
    return Array.isArray(folded) ? folded : LOST;
  } catch {
    return LOST;
  }
}

const isAffectedKey = (key) => typeof key === 'string' && ['commissions', 'clients'].some((prefix) => key.startsWith(prefix));

// Without days: on top while it's still to plan, else at the end
function inOrder(status) {
  const past = PAST.includes(status);
  return (a, b) => {
    if (!a.firstStart || !b.firstStart) return (a.firstStart ? 1 : 0) - (b.firstStart ? 1 : 0) || b.id - a.id;
    return past ? b.firstStart.localeCompare(a.firstStart) : a.firstStart.localeCompare(b.firstStart);
  };
}

// The way to move a card without dragging: on a phone or with the keyboard
function MoveMenu({ commission, onMove }) {
  const { t } = useTranslation(ADMIN_NS);
  const targets = COLUMNS.filter((status) => canMoveTo(commission, status));
  if (!targets.length) return null;
  const label = t('commissions.board.move', { title: commission.title });
  return (
    <MenuTrigger>
      <Button
        aria-label={label}
        className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-400 outline-none transition hover:bg-neutral-100 hover:text-neutral-700 focus-visible:ring-2 focus-visible:ring-gold-300 admin-dark:hover:bg-white/10 admin-dark:hover:text-neutral-200"
      >
        <ArrowRightLeft className="size-3.5" />
      </Button>
      <Popover placement="bottom end" className="admin-menu-in min-w-48 rounded-item border border-neutral-200 bg-white p-1.5 text-sm text-neutral-900 shadow-xl shadow-black/10 admin-dark:border-neutral-700 admin-dark:bg-neutral-800 admin-dark:text-neutral-100">
        <Menu aria-label={label} onAction={(status) => onMove(commission, status)} className="outline-none">
          {targets.map((status) => (
            <MenuItem key={status} id={status} className="cursor-pointer rounded-lg px-3 py-1.5 outline-none focus:bg-neutral-100 admin-dark:focus:bg-white/10">
              {t(`commissions.statuses.${status}`)}
            </MenuItem>
          ))}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}

function Card({ commission, dragged, onDrag, onMove }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const movable = COLUMNS.some((status) => canMoveTo(commission, status));
  const span = formatSpan(commission.firstStart, commission.lastEnd, i18n.language);

  return (
    <li
      draggable={movable}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', commission.title);
        onDrag(commission);
      }}
      onDragEnd={() => onDrag(null)}
      className={`group relative flex flex-col gap-2 rounded-item bg-white p-3 text-sm shadow-sm transition hover:shadow-md admin-dark:bg-neutral-700/70 ${movable ? 'cursor-grab active:cursor-grabbing' : ''} ${dragged ? 'opacity-40' : ''}`}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0 pt-0.5">
          {/* The whole card opens it */}
          <Link to={adminPath(`/commissies/${commission.id}`)} draggable={false} className="line-clamp-3 font-semibold break-words outline-none after:absolute after:inset-0 after:rounded-item focus-visible:after:ring-2 focus-visible:after:ring-gold-300">
            {commission.title}
          </Link>
          <p className="truncate text-neutral-500 admin-dark:text-neutral-400">{commission.client.name}</p>
        </div>
        <div className="relative z-10 -mr-1.5 -mt-1 flex shrink-0 items-center">
          <MoveMenu commission={commission} onMove={onMove} />
        </div>
      </div>
      <p className="flex items-start gap-1.5 text-xs text-neutral-500 admin-dark:text-neutral-400">
        <CalendarDays className="mt-px size-3.5 shrink-0" />
        <span>{span || t('commissions.board.noDays')}</span>
      </p>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 text-neutral-500 admin-dark:text-neutral-400" title={t('commissions.assignmentCount', { count: commission.assignmentCount })}>
          {commission.assignmentCount}
          {commission.assignmentTypes.map((type) => {
            const Icon = ASSIGNMENT_TYPE_ICONS[type];
            return <Icon key={type} className="size-3.5" aria-label={t(`commissions.assignmentTypes.${type}`)} />;
          })}
        </span>
        {commission.totalAmount > 0 && <span className="font-semibold tabular-nums">{formatMoney(commission.totalAmount, i18n.language)}</span>}
      </div>
    </li>
  );
}

function Column({ status, commissions, dragged, onDrag, onMove, folded, onFold }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const [over, setOver] = useState(false);
  const [shown, setShown] = useState(STEP);
  const sectionRef = useRef(null);
  const wasFolded = useRef(folded);
  const allowed = Boolean(dragged) && canMoveTo(dragged, status);
  const total = commissions.reduce((sum, commission) => sum + revenueOf(commission), 0);
  const label = t(`commissions.statuses.${status}`);

  // The drag ended somewhere: no column stays lit
  useEffect(() => {
    if (!dragged) setOver(false);
  }, [dragged]);

  // Just unfolded: all of it in view
  useEffect(() => {
    if (wasFolded.current && !folded) revealItem(sectionRef.current);
    wasFolded.current = folded;
  }, [folded]);

  const dropProps = {
    onDragOver: (e) => {
      if (!allowed) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setOver(true);
    },
    // Onto one of its own cards is still in it
    onDragLeave: (e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false),
    onDrop: (e) => {
      if (!allowed) return;
      e.preventDefault();
      setOver(false);
      onMove(dragged, status);
    },
  };
  // While dragging: where it can go lights up, the rest steps back
  const look = `rounded-card border transition ${over && allowed ? 'border-gold-300 bg-gold-100/30' : allowed ? 'border-dashed border-gold-300 bg-neutral-200/60 admin-dark:bg-white/5' : 'border-transparent bg-neutral-200/60 admin-dark:bg-white/5'} ${dragged && !allowed && dragged.status !== status ? 'opacity-50' : ''}`;
  const count = <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium tabular-nums text-neutral-600 admin-dark:bg-white/10 admin-dark:text-neutral-300">{commissions.length}</span>;

  if (folded) {
    return (
      <section {...dropProps} className={`${look} shrink-0 snap-start`}>
        <button type="button" onClick={onFold} aria-expanded={false} title={t('commissions.board.unfold', { status: label })} className="flex h-full w-12 cursor-pointer flex-col items-center gap-3 rounded-card py-3 transition hover:bg-neutral-200 admin-dark:hover:bg-white/5">
          <ChevronsRight className="size-4 shrink-0 text-neutral-500" />
          {count}
          <span className="text-sm font-medium [writing-mode:vertical-rl]">{label}</span>
        </button>
      </section>
    );
  }

  return (
    <section ref={sectionRef} {...dropProps} aria-label={label} className={`${look} flex w-[80vw] max-w-80 shrink-0 snap-start flex-col sm:w-80 md:min-h-0`}>
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 pb-2 pt-3">
        <h2 className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(status)}`}>{label}</h2>
        {count}
        <button type="button" onClick={onFold} aria-expanded aria-label={t('commissions.board.fold', { status: label })} title={t('commissions.board.fold', { status: label })} className="ml-auto flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-200 admin-dark:hover:bg-white/10">
          <ChevronsLeft className="size-4" />
        </button>
        {/* What fell through brings nothing in */}
        {!LOST.includes(status) && <p className="w-full px-0.5 text-xs tabular-nums text-neutral-500 admin-dark:text-neutral-400">{wholeEuros(total, i18n.language)}</p>}
      </header>
      <ul className="flex min-h-24 flex-1 flex-col gap-2 px-2 pb-2 md:overflow-y-auto md:[scrollbar-color:rgb(115_115_115/0.5)_transparent] md:[scrollbar-width:thin]">
        {commissions.slice(0, shown).map((commission) => (
          <Card key={commission.id} commission={commission} dragged={dragged?.id === commission.id} onDrag={onDrag} onMove={onMove} />
        ))}
        {!commissions.length && <li className="px-2 py-6 text-center text-xs text-neutral-500 admin-dark:text-neutral-400">{t(status === 'done' ? 'commissions.board.doneHint' : 'commissions.board.empty')}</li>}
        {commissions.length > shown && (
          <li>
            <button type="button" onClick={() => setShown(shown + STEP)} className="w-full cursor-pointer rounded-item py-2 text-xs font-medium transition hover:bg-white admin-dark:hover:bg-white/10">
              {t('commissions.board.more', { count: commissions.length - shown })}
            </button>
          </li>
        )}
      </ul>
    </section>
  );
}

/**
 * Commissies as a kanban board: a column per status, the same commissions as
 * the list. Dragging a card to
 * another column, or its menu, changes its status.
 */
export default function CommissionBoardPage() {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { mutate } = useSWRConfig();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [photographers, setPhotographers] = useState([]);
  const [dragged, setDragged] = useState(null);
  const [folded, setFolded] = useState(readFolded);
  const [moveError, setMoveError] = useState(null);
  // Several moves in a row: only the last one's answer brings the list back
  const moves = useRef(0);
  const { data: employees } = useSWR('commissions/employees', api.getAll);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams({ ...(query && { search: query }), ...(photographers.length && { employees: photographers.join(',') }) });
  const key = `commissions?${params}`;
  const { data: commissions, error, isLoading } = useSWR(key, api.getAll, { keepPreviousData: true });

  const move = async (commission, status) => {
    setDragged(null);
    if (!canMoveTo(commission, status)) return;
    setMoveError(null);
    moves.current += 1;
    // In its new column at once; what the server made of it follows
    mutate(key, (items) => items?.map((item) => (item.id === commission.id ? { ...item, status } : item)), { revalidate: false });
    try {
      await api.patch('commissions', { arg: { id: commission.id, status } });
    } catch (err) {
      setMoveError(err);
    } finally {
      moves.current -= 1;
      if (!moves.current) await mutate(isAffectedKey);
    }
  };

  const toggle = (status) => {
    const next = folded.includes(status) ? folded.filter((s) => s !== status) : [...folded, status];
    setFolded(next);
    try {
      localStorage.setItem(FOLDED_KEY, JSON.stringify(next));
    } catch {
      // Not remembered, still folded now
    }
  };

  return (
    <div className="flex flex-col gap-4 p-6 md:h-full">
      {/* All on one line; the search goes below when there's no room */}
      <section className="flex min-h-18 shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-card bg-white px-6 py-3 shadow-sm admin-dark:bg-neutral-800">
        <h1 className="text-2xl font-bold">{t('commissions.title')}</h1>
        <div className="flex flex-wrap items-center gap-3 max-xl:order-last max-xl:w-full xl:min-w-0 xl:flex-1 xl:flex-nowrap">
          <div className="relative min-w-56 flex-1 xl:min-w-48">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('commissions.search')}
              aria-label={t('commissions.search')}
              className="w-full rounded-full border border-neutral-300 bg-transparent py-1.5 pl-9 pr-3 text-sm outline-none transition focus:border-gold-300 admin-dark:border-neutral-600"
            />
          </div>
          <PhotographerFilter value={photographers} onChange={setPhotographers} employees={employees ?? []} colourOf={photographerColours(employees ?? [])} />
        </div>
        <Link to={adminPath('/commissies/nieuw')} className="flex items-center gap-2 rounded-full border border-transparent bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400">
          <Plus className="size-4" />
          {t('commissions.add')}
        </Link>
      </section>

      <ErrorMessage error={error ?? moveError} />

      {isLoading && !commissions ? (
        <Loader />
      ) : (
        commissions && (
          <SideScroller dragging={Boolean(dragged)}>
            {COLUMNS.map((status) => (
              <Column
                key={status}
                status={status}
                commissions={commissions.filter((commission) => commission.status === status).sort(inOrder(status))}
                dragged={dragged}
                onDrag={setDragged}
                onMove={move}
                folded={folded.includes(status)}
                onFold={() => toggle(status)}
              />
            ))}
          </SideScroller>
        )
      )}
    </div>
  );
}
