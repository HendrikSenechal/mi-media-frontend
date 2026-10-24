import { useCallback } from 'react';
import { useParams } from 'react-router-dom';

// Admin URLs carry the language like the rest of the site: /nl/login,
// /en/paginas... These helpers keep every link and redirect in the current
// language.

const LANG_PREFIX = /^\/(nl|en)(?=\/|$)/;

/** `path` ("/dashboard", or one that already has a language) in language `lang`. */
export function withLang(path, lang) {
  return `/${lang}${path.replace(LANG_PREFIX, '')}`;
}

/** Turns "/dashboard" into "/<current language>/dashboard". */
export function useAdminPath() {
  const { lang } = useParams();
  return useCallback((path) => withLang(path, lang), [lang]);
}
