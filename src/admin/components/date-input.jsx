import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { ADMIN_NS } from '../i18n/index.js';
import Select from './select.jsx';

const pad = (n) => String(n).padStart(2, '0');
const dayOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const HOURS = Array.from({ length: 24 }, (_, h) => pad(h));
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5));

// "vr 15/01/2027" (and ", 17:30" with a time)
function shown(value, withTime, lang) {
  if (!value) return '';
  const date = new Date(withTime ? value : `${value}T00:00`);
  if (Number.isNaN(date.getTime())) return value;
  const weekday = date.toLocaleDateString(lang, { weekday: 'short' }).replace(/\.$/, '');
  const day = `${weekday} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  return withTime ? `${day}, ${value.slice(11, 16)}` : day;
}

// The 6 weeks shown for a month, Monday first
function weeksOf(year, month) {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - ((first.getDay() + 6) % 7));
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

/**
 * A date (or date and time) field in the style of the webapp, instead of the
 * browser's own: a click anywhere on it opens a calendar, right below it and
 * lined up on its right (above it when there's no room). `value` is
 * "2027-01-15", or "2027-01-15T17:30" with `withTime`; `onChange` gets an
 * event-like { target: { value } }, as from an <input>. Empty fields can be
 * cleared unless `required`.
 */
export default function DateInput({ id, value, onChange, withTime = false, min, max, required = false, disabled = false, className = '', ...aria }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const lang = i18n.language;
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const day = value ? value.slice(0, 10) : '';
  const time = withTime && value ? value.slice(11, 16) : '10:00';
  // The month on show
  const [month, setMonth] = useState(() => new Date(`${day || dayOf(new Date())}T00:00`));
  const ref = useRef(null);
  const buttonRef = useRef(null);
  const dialogId = useId();
  const today = dayOf(new Date());

  // Close on a click outside it or Escape (back on the field)
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (event.type === 'keydown') {
        if (event.key !== 'Escape') return;
        buttonRef.current?.focus();
      } else if (ref.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const show = () => {
    const box = buttonRef.current?.getBoundingClientRect();
    const room = withTime ? 440 : 380;
    setUp(Boolean(box) && window.innerHeight - box.bottom < room && box.top > window.innerHeight - box.bottom);
    setMonth(new Date(`${day || today}T00:00`));
    setOpen(true);
  };
  const emit = (next) => onChange({ target: { value: next } });
  const outside = (d) => (min && d < min.slice(0, 10)) || (max && d > max.slice(0, 10));
  const pick = (d) => {
    if (outside(d)) return;
    emit(withTime ? `${d}T${time}` : d);
    if (!withTime) {
      setOpen(false);
      buttonRef.current?.focus();
    }
  };
  const setTime = (hours, minutes) => emit(`${day || today}T${hours}:${minutes}`);
  const [hours, minutes] = time.split(':');

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const weekdays = weeksOf(2024, 0)
    .slice(0, 7)
    .map((d) => d.toLocaleDateString(lang, { weekday: 'short' }).replace(/\.$/, '').slice(0, 2));
  const moveMonth = (step) => setMonth(new Date(year, monthIndex + step, 1));

  return (
    <div ref={ref} className="relative w-full">
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60 ${className} ${open ? 'border-gold-300 admin-dark:border-gold-300' : ''}`}
        {...aria}
      >
        <span className={`truncate ${value ? '' : 'text-neutral-400 admin-dark:text-neutral-500'}`}>{value ? shown(value, withTime, lang) : t('dateInput.choose')}</span>
        <CalendarDays className="size-4 shrink-0 text-neutral-500 admin-dark:text-neutral-400" />
      </button>

      {open && (
        <div
          id={dialogId}
          role="dialog"
          aria-label={t('dateInput.choose')}
          className={`admin-menu-in absolute right-0 z-40 w-72 rounded-card border border-neutral-200 bg-white p-3 text-sm shadow-xl shadow-black/10 admin-dark:border-neutral-700 admin-dark:bg-neutral-800 ${up ? 'bottom-full mb-2 origin-bottom-right' : 'top-full mt-2 origin-top-right'}`}
        >
          {/* The month, back and forward */}
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => moveMonth(-1)} aria-label={t('dateInput.previous')} className="flex size-8 cursor-pointer items-center justify-center rounded-full transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
              <ChevronLeft className="size-4" />
            </button>
            <p className="font-semibold capitalize">{month.toLocaleDateString(lang, { month: 'long', year: 'numeric' })}</p>
            <button type="button" onClick={() => moveMonth(1)} aria-label={t('dateInput.next')} className="flex size-8 cursor-pointer items-center justify-center rounded-full transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-0.5 text-center">
            {weekdays.map((name) => (
              <span key={name} className="py-1 text-[11px] font-semibold uppercase text-neutral-500 admin-dark:text-neutral-400">
                {name}
              </span>
            ))}
            {weeksOf(year, monthIndex).map((date) => {
              const d = dayOf(date);
              const selected = d === day;
              const off = outside(d);
              return (
                <button
                  key={d}
                  type="button"
                  disabled={off}
                  onClick={() => pick(d)}
                  aria-pressed={selected}
                  aria-label={date.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  className={`flex aspect-square cursor-pointer items-center justify-center rounded-full text-sm tabular-nums transition disabled:cursor-not-allowed disabled:opacity-30 ${
                    selected
                      ? 'bg-gold-gradient font-semibold text-(color:--admin-on-accent)'
                      : `hover:bg-neutral-100 admin-dark:hover:bg-white/10 ${d === today ? 'font-semibold ring-1 ring-neutral-900 ring-inset admin-dark:ring-white' : ''} ${date.getMonth() !== monthIndex ? 'text-neutral-400 admin-dark:text-neutral-500' : ''}`
                  }`}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>

          {/* The time, in steps of five minutes (an other one kept) */}
          {withTime && (
            <div className="mt-3 flex items-center gap-2 border-t border-neutral-100 pt-3 admin-dark:border-neutral-700">
              <span className="mr-auto text-xs font-semibold">{t('dateInput.time')}</span>
              <div className="w-20">
                <Select value={hours} onChange={(h) => setTime(h, minutes)} options={HOURS.map((h) => ({ value: h, label: h }))} aria-label={t('dateInput.hours')} />
              </div>
              <span className="font-semibold">:</span>
              <div className="w-20">
                <Select value={minutes} onChange={(m) => setTime(hours, m)} options={[...new Set([...MINUTES, minutes])].sort().map((m) => ({ value: m, label: m }))} aria-label={t('dateInput.minutes')} />
              </div>
            </div>
          )}

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-neutral-100 pt-3 admin-dark:border-neutral-700">
            <button type="button" onClick={() => pick(today)} disabled={outside(today)} className="cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 admin-dark:hover:bg-white/10">
              {t('dateInput.today')}
            </button>
            <div className="flex gap-2">
              {!required && value && (
                <button
                  type="button"
                  onClick={() => {
                    emit('');
                    setOpen(false);
                  }}
                  className="flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-100 admin-dark:text-neutral-300 admin-dark:hover:bg-white/10"
                >
                  <X className="size-3.5" />
                  {t('dateInput.clear')}
                </button>
              )}
              {withTime && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    buttonRef.current?.focus();
                  }}
                  className="cursor-pointer rounded-full bg-neutral-900 px-3 py-1 text-xs font-semibold text-white transition hover:bg-neutral-700 admin-dark:bg-white admin-dark:text-neutral-900 admin-dark:hover:bg-neutral-200"
                >
                  {t('dateInput.done')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
