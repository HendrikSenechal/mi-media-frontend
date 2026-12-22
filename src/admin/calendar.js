import { useEffect, useState } from 'react';

// The month grid the calendars share (commissions, your jobs): its weeks,
// days and how many items fit in a day.

// A day in a cell before "+2 more", when the weeks' height isn't known
const MAX_PER_DAY = 3;
// A cell's padding and day number, and each line in it (item or "+2 more")
// with the gap above it, in pixels
const CELL_TOP = 12 + 24;
const LINE = 20 + 4;

/** How many lines fit in a week `height` pixels high. */
export const linesIn = (height) => (height ? Math.max(1, Math.floor((height - CELL_TOP) / LINE)) : MAX_PER_DAY);

/** The height of the element the returned ref is on (once it's there), kept up to date. */
export function useHeight() {
  const [element, setElement] = useState(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, height];
}

export const pad = (n) => String(n).padStart(2, '0');
/** "2027-06-12" for a local date. */
export const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** The month from ?maand=2027-06, else this one. */
export function monthFrom(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(value ?? '');
  const now = new Date();
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, 1) : new Date(now.getFullYear(), now.getMonth(), 1);
}

/** The weeks shown: from the Monday before the 1st to the Sunday after the last day. */
export function weeksOf(month) {
  const first = addDays(month, -((month.getDay() + 6) % 7));
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const end = addDays(last, 6 - ((last.getDay() + 6) % 7));
  const weeks = [];
  for (let day = first; day <= end; day = addDays(day, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
  }
  return weeks;
}

// A job that goes on past midnight (a party until 02:00) stays on the day
// it starts: when it lasts under a day and ends before noon
const NIGHT_ENDS_BEFORE = '12:00';
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The days a period ({ startAt, endAt }) covers. One ending at midnight
 * stops the day before; a night (shorter than a day, ending the next
 * morning) is only on the day it starts.
 */
export function daysOf(item) {
  const start = new Date(`${item.startAt.slice(0, 10)}T00:00`);
  const endAt = new Date(item.endAt);
  const night = endAt - new Date(item.startAt) < DAY_MS && item.endAt.slice(11, 16) < NIGHT_ENDS_BEFORE;
  const end = night ? addDays(endAt, -1) : endAt;
  const days = [];
  for (let day = start; dayKey(day) <= dayKey(end); day = addDays(day, 1)) days.push(dayKey(day));
  return days.length ? days : [dayKey(start)];
}

// How a day looks in a month: past days greyed and striped out (the stripes
// fixed to the window, so they run on across cells), their items (everything
// below the day's header row) faded, full on hover; today in black (white
// in dark mode), not the theme's colour; days outside the month lighter
const PAST_CELL = 'bg-neutral-100 bg-fixed bg-[image:repeating-linear-gradient(-45deg,rgb(0_0_0/0.1)_0_2px,transparent_2px_9px)] admin-dark:bg-black/30 admin-dark:bg-[image:repeating-linear-gradient(-45deg,rgb(255_255_255/0.09)_0_2px,transparent_2px_9px)] [&>*:not(:first-child)]:opacity-45 [&>*:not(:first-child)]:saturate-50 hover:[&>*:not(:first-child)]:opacity-100 hover:[&>*:not(:first-child)]:saturate-100';
const PAST_NUMBER = 'text-neutral-400 admin-dark:text-neutral-500';

/** Classes for a day's cell and its number: { cell, number }. `day` and `today` as "2027-06-12". */
export function dayLook(day, today, inMonth) {
  const past = day < today;
  return {
    cell: past ? PAST_CELL : inMonth ? '' : 'bg-neutral-50 admin-dark:bg-black/10',
    number:
      day === today
        ? 'bg-neutral-900 font-bold text-white admin-dark:bg-white admin-dark:text-neutral-900'
        : past
          ? `${PAST_NUMBER} ${inMonth ? '' : 'opacity-60'}`
          : inMonth
            ? 'text-neutral-700 admin-dark:text-neutral-200'
            : 'text-neutral-400 admin-dark:text-neutral-500',
  };
}

/** A day's heading and items in the phone list: { heading, items }. */
export function listDayLook(day, today) {
  if (day === today) return { heading: 'font-bold underline underline-offset-4', items: '' };
  return day < today ? { heading: PAST_NUMBER, items: '[&>*:not(:first-child)]:opacity-45' } : { heading: '', items: '' };
}

// The colours a photographer can have in the calendars, Google Calendar's
// calendar colours: two rows of eleven, strong, then lighter and a colour
// of your own. Left out: Banana (the HS Studio theme's yellow) and the greys
// (grey is a job nobody is on yet). What's saved is the hex code.
export const CALENDAR_COLOURS = [
  ['#d50000', 'tomato'],
  ['#f4511e', 'tangerine'],
  ['#f09300', 'mango'],
  ['#e4c441', 'citron'],
  ['#0b8043', 'basil'],
  ['#009688', 'eucalyptus'],
  ['#039be5', 'peacock'],
  ['#4285f4', 'cobalt'],
  ['#3f51b5', 'blueberry'],
  ['#8e24aa', 'grape'],
  ['#ad1457', 'radicchio'],
  ['#e67c73', 'flamingo'],
  ['#ef6c00', 'pumpkin'],
  ['#c0ca33', 'avocado'],
  ['#7cb342', 'pistachio'],
  ['#33b679', 'sage'],
  ['#7986cb', 'lavender'],
  ['#b39ddb', 'wisteria'],
  ['#9e69af', 'amethyst'],
  ['#d81b60', 'cherryBlossom'],
  ['#795548', 'cocoa'],
].map(([hex, name]) => ({ hex, name }));

// The order the automatic ones are handed out in: neighbours far apart
export const AUTO_COLOURS = ['#039be5', '#d50000', '#0b8043', '#8e24aa', '#f09300', '#3f51b5', '#d81b60', '#009688', '#795548', '#e67c73', '#7cb342', '#4285f4', '#ef6c00', '#9e69af', '#33b679', '#ad1457', '#e4c441', '#7986cb', '#c0ca33', '#b39ddb', '#f4511e'];

/**
 * Each photographer's colour, the same everywhere (calendars, maps): the one
 * chosen for them (Gebruikers), else one of the colours nobody chose, by
 * their place in `team` (someone no longer in it by their id). `more`:
 * other { employeeId, employeeColour } pairs known (a calendar's jobs).
 * Returns (employeeId) => hex.
 */
export function photographerColours(team = [], more = []) {
  const chosen = new Map(
    [...more, ...team.map((member) => ({ employeeId: member.id, employeeColour: member.calendarColour }))]
      .filter((item) => item.employeeColour)
      .map((item) => [item.employeeId, item.employeeColour]),
  );
  const taken = new Set([...chosen.values()].map((hex) => hex.toLowerCase()));
  const free = AUTO_COLOURS.filter((hex) => !taken.has(hex));
  const unchosen = team.filter((member) => !chosen.has(member.id));
  return (employeeId) => {
    const own = chosen.get(employeeId);
    if (own) return own;
    const list = free.length ? free : AUTO_COLOURS;
    const place = unchosen.findIndex((member) => member.id === employeeId);
    return list[(place >= 0 ? place : employeeId) % list.length];
  };
}

// A colour too close to grey to tell from a job nobody is on yet: its
// channels lie less than 40 (of 255) apart, as the backend checks
export const isGreyish = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return Math.max(r, g, b) - Math.min(r, g, b) < 40;
};

// An item in a photographer's colour (any hex code): a light fill of it,
// stronger in dark mode; the colour goes in as --cal (calendarStyle)
export const CALENDAR_ITEM_CLASS = 'bg-(--cal)/35 text-neutral-900 hover:bg-(--cal)/45 admin-dark:bg-(--cal)/50 admin-dark:text-white admin-dark:hover:bg-(--cal)/65';
export const calendarStyle = (hex) => ({ '--cal': hex });
