// Shared by the webapp's forms: the same checks the backend makes, so a
// mistake shows next to its field before saving. Empty optional fields pass.
import { useEffect, useState } from 'react';

const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

export const isEmail = (value) => EMAIL_PATTERN.test(value.trim());

/** Belgian enterprise number (0123.456.749, BE0123456749), with its check digits. */
export function isEnterpriseNumber(value) {
  let digits = value.replace(/^\s*BE/i, '').replace(/\D/g, '');
  // Old numbers had 9 digits: a leading 0 makes them current
  if (digits.length === 9) digits = `0${digits}`;
  return /^[01]\d{9}$/.test(digits) && 97 - (Number(digits.slice(0, 8)) % 97) === Number(digits.slice(8));
}

/** Any common notation of a phone number: 09 123 45 67, +32 9 123 45 67, 0032... */
export function isTelephone(value) {
  let phone = value.replace(/[\s./()-]/g, '');
  if (phone.startsWith('00')) phone = `+${phone.slice(2)}`;
  else if (phone.startsWith('0')) phone = `+32${phone.slice(1)}`;
  return /^\+\d{8,15}$/.test(phone);
}

/** A website with a domain, with or without https:// */
export function isWebsite(value) {
  const url = /^https?:\/\//i.test(value.trim()) ? value.trim() : `https://${value.trim()}`;
  try {
    return new URL(url).hostname.includes('.');
  } catch {
    return false;
  }
}

// Postal codes of the countries a client can be in
const POSTAL_CODES = {
  BE: /^\d{4}$/,
  LU: /^(L-?)?\d{4}$/i,
  NL: /^\d{4} ?[A-Z]{2}$/i,
  FR: /^\d{5}$/,
  DE: /^\d{5}$/,
};
export const isPostalCode = (value, country) => POSTAL_CODES[country]?.test(value.trim()) ?? true;

/** An amount in euros: zero or more, at most two decimals. */
export const isAmount = (value) => /^\d+([.,]\d{1,2})?$/.test(String(value).trim());

/** The id of a field's error text. */
export const errorId = (id) => `${id}-error`;

/** The input's attributes that tie it to its error (none while it's right). */
export const invalidProps = (id, error) => (error ? { 'aria-invalid': true, 'aria-describedby': errorId(id) } : {});

/**
 * A form's field errors (translation keys by field name). `validate` turns
 * the values into those errors; they show once saving was tried, and then
 * follow every change. An error from the backend stays on its field until
 * that field changes.
 */
export function useFieldErrors(validate, values) {
  const [tried, setTried] = useState(false);
  const [server, setServer] = useState({});
  // Raised to move to the first wrong field, once its error has rendered
  const [focusRequest, setFocusRequest] = useState(0);
  useEffect(() => {
    if (!focusRequest) return;
    const field = document.querySelector('[aria-invalid="true"]');
    if (!field) return;
    field.focus({ preventScroll: true });
    // Only up or down, to the middle of whatever scrolls: never sideways
    let scroller = field.parentElement;
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) {
      scroller = scroller.parentElement;
    }
    const box = scroller?.getBoundingClientRect() ?? { top: 0, height: window.innerHeight };
    const top = field.getBoundingClientRect().top - box.top - box.height / 2;
    (scroller ?? window).scrollBy({ top, behavior: 'smooth' });
  }, [focusRequest]);
  const errors = tried ? validate(values) : {};
  for (const [field, { key, value }] of Object.entries(server)) {
    if (values[field] === value && !errors[field]) errors[field] = key;
  }

  return {
    errors,
    /** True when the values can be saved; otherwise shows the errors and focuses the first. */
    check() {
      setTried(true);
      setServer({});
      const valid = Object.keys(validate(values)).length === 0;
      if (!valid) setFocusRequest((n) => n + 1);
      return valid;
    },
    /** An error the backend found, shown on that field. */
    setServerError(field, key) {
      setServer({ [field]: { key, value: values[field] } });
      setFocusRequest((n) => n + 1);
    },
  };
}

