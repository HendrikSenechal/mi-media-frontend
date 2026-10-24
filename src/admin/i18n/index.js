import i18n from '../../i18n/index.js';
import en from './locales/en.json';
import nl from './locales/nl.json';

// The admin's texts live in their own "admin" namespace on the site's i18next
// instance, so the public site's bundle doesn't carry them. The language
// itself comes from the URL (/nl/..., /en/...), like on the rest of the site;
// the last one used is also remembered, so old links without a language
// (see legacy-redirect.jsx) open in it.

export const ADMIN_NS = 'admin';
export const ADMIN_LANGUAGES = ['nl', 'en'];
const STORAGE_KEY = 'adminLanguage';

i18n.addResourceBundle('nl', ADMIN_NS, nl, true, true);
i18n.addResourceBundle('en', ADMIN_NS, en, true, true);

export function setAdminLanguage(code) {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // not remembered, but still switched for this visit
  }
  document.documentElement.lang = code;
  if (i18n.language !== code) i18n.changeLanguage(code);
}
