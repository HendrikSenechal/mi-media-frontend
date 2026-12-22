import { useState } from 'react';
import useSWR from 'swr';
import * as api from '../api/index.js';
import { useUnsaved } from '../contexts/unsaved.js';

export const TEXT_LANGS = ['nl', 'en'];

/** Admin name of a group of texts ("Tegel 1 · Event & corporate"). */
export const textGroupLabel = (t, page, group) =>
  t([`pages.texts.groups.${page}.${group}`, `pages.texts.groups.${group}`], { defaultValue: group });

/**
 * A page's editable texts, grouped in page order: { groups: [{ name,
 * fields }], toggles, editedCount, error, missing (the page has none),
 * refresh }. `toggles` are the sections' visibility settings by group
 * ({ [group]: field }); they're not among the groups' fields, as they have
 * their own switch (visibility-toggle.jsx) instead of a text field.
 */
export function usePageTexts(page) {
  const { data, error, mutate } = useSWR(page ? `page-texts/${page}` : null, api.getById, { shouldRetryOnError: false });
  const missing = error?.response?.status === 404;

  const groups = [];
  const toggles = {};
  for (const field of data?.fields ?? []) {
    if (field.toggle) {
      toggles[field.group] = field;
      continue;
    }
    const group = groups.find((g) => g.name === field.group);
    if (group) group.fields.push(field);
    else groups.push({ name: field.group, fields: [field] });
  }

  return {
    loaded: Boolean(data),
    groups,
    toggles,
    editedCount: (data?.fields ?? []).filter((f) => !f.toggle && (f.nl || f.en)).length,
    error: missing ? null : error,
    missing,
    refresh: mutate,
  };
}

/**
 * The state of a set of text fields that are saved together, possibly
 * spread over a card (the posts of the socials card): their values, which
 * changed, and saving them. `fields` come from usePageTexts.
 */
export function useTextsForm(page, fields, onSaved) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((f) => [f.key, { nl: f.nl ?? '', en: f.en ?? '' }])),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  const changed = fields.filter((f) => TEXT_LANGS.some((lang) => (values[f.key]?.[lang] ?? '').trim() !== (f[lang] ?? '')));

  const setField = (key, next) => {
    setSaved(false);
    setValues((v) => ({ ...v, [key]: next }));
  };

  useUnsaved(changed.length > 0);

  const save = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const texts = Object.fromEntries(changed.map((f) => [f.key, values[f.key]]));
      await api.put(`page-texts/${page}`, { arg: { texts } });
      await onSaved?.();
      setSaved(true);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  return { values, setField, changed, save, saving, saved, error };
}
