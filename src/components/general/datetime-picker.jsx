import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import {
  Calendar,
  CalendarGrid,
  CalendarGridHeader,
  CalendarHeaderCell,
  CalendarGridBody,
  CalendarCell,
  Button as AriaButton,
  Heading,
  I18nProvider,
} from 'react-aria-components';
import { parseDate, today, getLocalTimeZone } from '@internationalized/date';
import { CalendarClock, ChevronLeft, ChevronRight } from 'lucide-react';

const POPOVER_HEIGHT = 480; // calendar + wheel + Done button, used for flip-up math

const ITEM_HEIGHT = 40;
const VISIBLE_COUNT = 5; // must be odd
const PAD_COUNT = Math.floor(VISIBLE_COUNT / 2);

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1); // 1..12
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5); // 0,5,...,55
const PERIODS = ['AM', 'PM'];

const pad = (n) => String(n).padStart(2, '0');

// hour12 (1-12) + period -> "HH:MM" 24h, zero-padded so string comparison works
function to24(hour12, minute, period) {
  let h = hour12 % 12;
  if (period === 'PM') h += 12;
  return `${pad(h)}:${pad(minute)}`;
}

function parseTime24(value) {
  if (!value) return null;
  const [hStr, mStr] = value.split(':');
  const h24 = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (Number.isNaN(h24) || Number.isNaN(m)) return null;
  const period = h24 >= 12 ? 'PM' : 'AM';
  let h12 = h24 % 12;
  if (h12 === 0) h12 = 12;
  const roundedMin = (Math.round(m / 5) * 5) % 60;
  return { hour12: h12, minute: roundedMin, period };
}

// "YYYY-MM-DDTHH:MM" <-> { datePart, timePart }. Zero-padded throughout, so
// plain string comparison ("<"/">") already sorts chronologically — used
// both here and in the contact form's zod schema to compare two values.
function splitValue(value) {
  if (!value) return { datePart: null, timePart: null };
  const [datePart, timePart] = value.split('T');
  return { datePart: datePart || null, timePart: timePart || null };
}

/** One scrollable, snap-to-center column (hour / minute / period) — same wheel as TimePickerField. */
function Wheel({ items, labelFn, selectedIndex, onSettle, ariaLabel, dark }) {
  const containerRef = useRef(null);
  const scrollTimeout = useRef(null);
  const isProgrammaticScroll = useRef(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const target = selectedIndex * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - target) > 1) {
      isProgrammaticScroll.current = true;
      el.scrollTo({ top: target, behavior: 'auto' });
      requestAnimationFrame(() => {
        isProgrammaticScroll.current = false;
      });
    }
  }, [selectedIndex]);

  const handleScroll = () => {
    if (isProgrammaticScroll.current) return;
    if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    scrollTimeout.current = setTimeout(() => {
      const el = containerRef.current;
      if (!el) return;
      const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
      onSettle(Math.max(0, Math.min(items.length - 1, idx)));
    }, 120);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      onSettle(Math.max(0, selectedIndex - 1));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onSettle(Math.min(items.length - 1, selectedIndex + 1));
    }
  };

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="listbox"
      aria-label={ariaLabel}
      className="hide-scrollbar flex-1 overflow-y-auto focus:outline-none"
      style={{
        height: ITEM_HEIGHT * VISIBLE_COUNT,
        scrollSnapType: 'y mandatory',
        scrollBehavior: 'smooth',
        paddingTop: ITEM_HEIGHT * PAD_COUNT,
        paddingBottom: ITEM_HEIGHT * PAD_COUNT,
      }}
    >
      {items.map((item, i) => {
        const isSelected = i === selectedIndex;
        return (
          <div
            key={item}
            role="option"
            aria-selected={isSelected}
            onClick={() => onSettle(i)}
            className={`flex items-center justify-center cursor-pointer select-none transition-colors duration-150 ${
              isSelected
                ? 'text-gold-200 text-xl font-semibold'
                : dark ? 'text-white/35 text-base' : 'text-neutral-400 text-base'
            }`}
            style={{ height: ITEM_HEIGHT, scrollSnapAlign: 'center' }}
          >
            {labelFn(item)}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Combined date + time picker: one trigger, one popover with a calendar
 * stacked above an hour/minute/AM-PM wheel and a single Done button.
 * Value is a single "YYYY-MM-DDTHH:MM" string (no timezone).
 * `minValue` (same format) clamps the earliest selectable moment — pass
 * another day's `start` value here to keep an `end` picker from landing
 * before it, Apple-picker style (see `commit` below).
 */
export default function DateTimePickerField({
  value,
  onChange,
  error,
  placeholder,
  minValue,
  dark = true,
  strong = false,
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState(null);
  const popoverRef = useRef(null);
  const triggerRef = useRef(null);
  const { i18n, t } = useTranslation();
  const locale = i18n.language?.startsWith('nl') ? 'nl-BE' : 'en-US';

  const { datePart, timePart } = splitValue(value);
  const parsedDate = datePart ? parseDate(datePart) : null;
  const parsedTime = parseTime24(timePart) || { hour12: 9, minute: 0, period: 'AM' };

  const { datePart: minDatePart } = splitValue(minValue);
  const minDate = minDatePart ? parseDate(minDatePart) : today(getLocalTimeZone()).add({ days: 1 });

  const hourIndex = Math.max(0, HOURS.indexOf(parsedTime.hour12));
  const minuteIndex = Math.max(0, MINUTES.indexOf(parsedTime.minute));
  const periodIndex = Math.max(0, PERIODS.indexOf(parsedTime.period));

  const commit = (nextDate, nextHour12, nextMinute, nextPeriod) => {
    if (!nextDate) return;
    const nextTime = to24(nextHour12, nextMinute, nextPeriod);
    let next = `${nextDate.toString()}T${nextTime}`;
    if (minValue && next < minValue) {
      next = minValue; // clamp up to the earliest allowed moment, Apple-picker style
    }
    onChange(next);
  };

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    const updateCoords = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpward = spaceBelow < POPOVER_HEIGHT && rect.top > POPOVER_HEIGHT;
      setCoords({
        top: openUpward ? rect.top - POPOVER_HEIGHT - 8 : rect.bottom + 8,
        left: rect.left,
        width: rect.width,
      });
    };
    updateCoords();
    window.addEventListener('resize', updateCoords);
    window.addEventListener('scroll', updateCoords, true);
    return () => {
      window.removeEventListener('resize', updateCoords);
      window.removeEventListener('scroll', updateCoords, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const displayValue = parsedDate && timePart
    ? `${new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
      parsedDate.toDate(getLocalTimeZone()),
    )}, ${parsedTime.hour12}:${pad(parsedTime.minute)} ${parsedTime.period}`
    : null;

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left transition focus:outline-none cursor-pointer focus:ring-1 ${
          strong ? 'bg-white/15' : dark ? 'bg-white/5' : 'bg-neutral-100'
        } ${
          error
            ? 'border-red-500 bg-red-500/5 focus:border-red-500 focus:ring-red-500'
            : strong
              ? 'border-white/25 focus:border-gold-200/70 focus:ring-gold-200/70'
              : dark
                ? 'border-white/10 focus:border-gold-200/60 focus:ring-gold-200/60'
                : 'border-neutral-300 focus:border-gold-200/60 focus:ring-gold-200/60'
        } ${
          displayValue
            ? dark ? 'text-white' : 'text-neutral-900'
            : strong ? 'text-white' : dark ? 'text-white/40' : 'text-neutral-400'
        }`}
      >
        <CalendarClock className="h-4 w-4 shrink-0 text-gold-200" />
        <span className="truncate">{displayValue ?? placeholder}</span>
      </button>

      {open && coords && createPortal(
        <div
          ref={popoverRef}
          style={{ position: 'fixed', top: coords.top, left: coords.left, width: Math.max(coords.width, 280) }}
          className={`z-50 rounded-2xl border p-3 shadow-2xl ${
            dark
              ? 'border-white/10 bg-neutral-800 shadow-neutral-900/20'
              : 'border-neutral-200 bg-white shadow-neutral-900/10'
          }`}
        >
          <I18nProvider locale={locale}>
            <Calendar
              value={parsedDate}
              onChange={(date) => commit(date, parsedTime.hour12, parsedTime.minute, parsedTime.period)}
              minValue={minDate}
            >
              <header className="mb-2 flex items-center justify-between px-1">
                <AriaButton
                  slot="previous"
                  className={
                    dark
                      ? 'rounded-full p-1 text-white/70 outline-none hover:bg-white/10 hover:text-white'
                      : 'rounded-full p-1 text-neutral-500 outline-none hover:bg-neutral-900/5 hover:text-neutral-900'
                  }
                >
                  <ChevronLeft size={16} />
                </AriaButton>
                <Heading className={`text-sm font-semibold ${dark ? 'text-white' : 'text-neutral-900'}`} />
                <AriaButton
                  slot="next"
                  className={
                    dark
                      ? 'rounded-full p-1 text-white/70 outline-none hover:bg-white/10 hover:text-white'
                      : 'rounded-full p-1 text-neutral-500 outline-none hover:bg-neutral-900/5 hover:text-neutral-900'
                  }
                >
                  <ChevronRight size={16} />
                </AriaButton>
              </header>
              <CalendarGrid className="border-collapse">
                <CalendarGridHeader>
                  {(day) => (
                    <CalendarHeaderCell
                      className={`pb-1 text-xs font-normal ${dark ? 'text-white/50' : 'text-neutral-400'}`}
                    >
                      {day}
                    </CalendarHeaderCell>
                  )}
                </CalendarGridHeader>
                <CalendarGridBody>
                  {(date) => (
                    <CalendarCell
                      date={date}
                      className={`h-8 w-8 cursor-pointer rounded-full text-center text-sm outline-none transition data-[selected]:font-semibold data-[selected]:bg-gold-200 data-[today]:font-bold data-[today]:text-gold-200 data-[disabled]:cursor-not-allowed data-[focus-visible]:ring-1 data-[focus-visible]:ring-gold-200/60 ${
                        dark
                          ? 'text-white hover:bg-gold-200/20 data-[selected]:text-black data-[outside-month]:text-white/20 data-[disabled]:text-white/20'
                          : 'text-neutral-800 hover:bg-gold-200/10 data-[selected]:text-white data-[outside-month]:text-neutral-300 data-[disabled]:text-neutral-300'
                      }`}
                    />
                  )}
                </CalendarGridBody>
              </CalendarGrid>
            </Calendar>
          </I18nProvider>

          <div className={`my-3 border-t ${dark ? 'border-white/10' : 'border-neutral-200'}`} />

          <div className="relative">
            {/* center selection band */}
            <div
              className={`pointer-events-none absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 rounded-lg border-y border-gold-200/30 ${
                dark ? 'bg-white/5' : 'bg-neutral-900/5'
              }`}
              style={{ height: ITEM_HEIGHT }}
            />

            <div className="relative z-[1] flex">
              <Wheel
                items={HOURS}
                labelFn={(h) => h}
                selectedIndex={hourIndex}
                onSettle={(i) => commit(parsedDate, HOURS[i], parsedTime.minute, parsedTime.period)}
                ariaLabel={t('timepicker.hour', 'Hour')}
                dark={dark}
              />
              <div className={`flex items-center text-xl select-none ${dark ? 'text-white/40' : 'text-neutral-400'}`}>:</div>
              <Wheel
                items={MINUTES}
                labelFn={pad}
                selectedIndex={minuteIndex}
                onSettle={(i) => commit(parsedDate, parsedTime.hour12, MINUTES[i], parsedTime.period)}
                ariaLabel={t('timepicker.minute', 'Minute')}
                dark={dark}
              />
              <Wheel
                items={PERIODS}
                labelFn={(p) => p}
                selectedIndex={periodIndex}
                onSettle={(i) => commit(parsedDate, parsedTime.hour12, parsedTime.minute, PERIODS[i])}
                ariaLabel={t('timepicker.period', 'AM/PM')}
                dark={dark}
              />
            </div>

            {/* fades so edge items look like they trail off, like iOS pickers */}
            <div
              className={`pointer-events-none absolute inset-x-0 top-0 z-[2] bg-gradient-to-b to-transparent ${
                dark ? 'from-neutral-800' : 'from-white'
              }`}
              style={{ height: ITEM_HEIGHT * PAD_COUNT }}
            />
            <div
              className={`pointer-events-none absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-t to-transparent ${
                dark ? 'from-neutral-800' : 'from-white'
              }`}
              style={{ height: ITEM_HEIGHT * PAD_COUNT }}
            />
          </div>

          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={`rounded-lg px-3 py-1 text-sm font-medium text-gold-200 cursor-pointer ${
                dark ? 'hover:bg-white/5' : 'hover:bg-neutral-900/5'
              }`}
            >
              {t('contactform.submitTime', 'Done')}
            </button>
          </div>
        </div>,
        document.body,
      )}

      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { scrollbar-width: none; -ms-overflow-style: none; }
      `}</style>
    </div>
  );
}
