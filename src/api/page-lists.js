import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LISTS } from './page-list-defaults.js';

const API_URL = import.meta.env.VITE_API_URL;

// Every saved list, fetched once for the whole site: { page: { list: items } }
let savedLists;
function loadSavedLists() {
  if (!API_URL || typeof window === 'undefined') return Promise.resolve({});
  savedLists ??= fetch(`${API_URL}/page-lists`)
    .then((res) => (res.ok ? res.json() : {}))
    .catch(() => ({}));
  return savedLists;
}

/**
 * The items of a list in the current language, as
 * [{ id, photo, ...fields }]: the saved ones from the admin, or the
 * default ones while they load or when the list was never saved. A text
 * that's empty in this language falls back to the other language.
 */
export function usePageList(page, list) {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'nl';
  const other = lang === 'en' ? 'nl' : 'en';
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    let current = true;
    loadSavedLists().then((all) => {
      if (current) setSaved(all?.[page]?.[list] ?? null);
    });
    return () => {
      current = false;
    };
  }, [page, list]);

  if (saved) {
    return saved.map((item) => ({
      ...Object.fromEntries(
        Object.keys({ ...item.nl, ...item.en }).map((field) => [field, item[lang]?.[field] || item[other]?.[field] || '']),
      ),
      id: item.id,
      photo: item.photo ?? null,
    }));
  }

  return (DEFAULT_LISTS[page]?.[list] ?? []).map((item) => ({
    ...Object.fromEntries(Object.entries(item.keys).map(([field, key]) => [field, t(key)])),
    id: item.id,
    photo: item.photo ?? null,
  }));
}
