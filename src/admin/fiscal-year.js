import { useSyncExternalStore } from 'react';
import useSWR from 'swr';
import * as api from './api/index.js';

// The fiscal year the webapp shows (the calendar year), picked in the top bar
// and remembered in this browser: the dashboard's figures, the costs and the
// commissions follow it. A cost counts on its booking day (else its
// document's), a commission on the day its last period ends.

const KEY = 'admin-fiscal-year';
const listeners = new Set();

const thisYear = () => new Date().getFullYear();

function read() {
  try {
    const year = Number(localStorage.getItem(KEY));
    return Number.isInteger(year) && year > 2000 ? year : thisYear();
  } catch {
    return thisYear();
  }
}

let current = read();

export function setFiscalYear(year) {
  current = year;
  try {
    // This year is the default: nothing to remember
    if (year === thisYear()) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(year));
  } catch {
    // Not remembered, still shown
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The fiscal year being looked at, and the function that picks another. */
export function useFiscalYear() {
  return [useSyncExternalStore(subscribe, () => current), setFiscalYear];
}

/** The fiscal years with their quarters, newest first (closed, figures). */
export function useFiscalYears(enabled = true) {
  return useSWR(enabled ? 'fiscal-years' : null, api.getAll);
}

/** "2026-11-06" -> 4 */
export const quarterOf = (day) => Math.ceil(Number(day.slice(5, 7)) / 3);

/** The day a cost counts on. */
export const costDay = (cost) => cost.bookingDate || cost.date;
