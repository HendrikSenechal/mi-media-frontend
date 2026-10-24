import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import nl from './locales/nl.json';

i18n
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        translation: en,
      },
      nl: {
        translation: nl,
      },
    },

    fallbackLng: 'nl',

    interpolation: {
      escapeValue: false,
    },

    // Re-render when texts are added after startup (the edited texts below)
    react: {
      bindI18nStore: 'added',
    },
  });

// { 'landing.tiles.event.title': 'x' } -> { landing: { tiles: { event: { title: 'x' } } } }
function nest(flat) {
  const result = {};
  for (const [key, value] of Object.entries(flat)) {
    const parts = key.split('.');
    let node = result;
    parts.slice(0, -1).forEach((part) => {
      node[part] ??= {};
      node = node[part];
    });
    node[parts.at(-1)] = value;
  }
  return result;
}

// Texts edited in the admin replace the defaults above once they've loaded.
// Without a backend (or while it loads) the site shows its own texts.
const API_URL = import.meta.env.VITE_API_URL;

if (typeof window !== 'undefined' && API_URL) {
  fetch(`${API_URL}/page-texts`)
    .then((res) => (res.ok ? res.json() : null))
    .then((texts) => {
      if (!texts) return;
      for (const [lang, values] of Object.entries(texts)) {
        if (Object.keys(values).length) i18n.addResourceBundle(lang, 'translation', nest(values), true, true);
      }
    })
    .catch(() => {});
}

export default i18n;
