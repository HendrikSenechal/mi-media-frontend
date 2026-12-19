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

/** The days a period ({ startAt, endAt }) covers; one ending at midnight stops the day before. */
export function daysOf(item) {
  const start = new Date(`${item.startAt.slice(0, 10)}T00:00`);
  const endAt = new Date(item.endAt);
  const end = item.endAt.slice(11) === '00:00' ? addDays(endAt, -1) : endAt;
  const days = [];
  for (let day = start; dayKey(day) <= dayKey(end); day = addDays(day, 1)) days.push(dayKey(day));
  return days.length ? days : [dayKey(start)];
}
