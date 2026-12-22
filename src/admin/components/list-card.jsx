import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { useUnsaved } from '../contexts/unsaved.js';
import { ADMIN_NS } from '../i18n/index.js';
import { TextFields, TextsSaveBar } from './page-texts.jsx';
import { useTextsForm } from './page-texts-data.js';
import { DEFAULT_LISTS } from '../../api/page-list-defaults.js';
// The texts the site ships with, for the default items
import siteNl from '../../i18n/locales/nl.json';
import siteEn from '../../i18n/locales/en.json';
import { dangerClass } from '../buttons.js';

const SITE_TEXTS = { nl: siteNl, en: siteEn };
const siteText = (lang, key) => key.split('.').reduce((node, part) => node?.[part], SITE_TEXTS[lang]) ?? '';

// A new item's id: random, stays the same while the item exists
const newId = () => Math.random().toString(36).slice(2, 10);

const snapshot = (items) => JSON.stringify(items);

/**
 * The items the page shows while the list was never saved: the defaults,
 * with their current texts (an edited text from the admin, or the site's
 * own), so the first save stores exactly what's on the page.
 */
function defaultItems(page, list, overrides) {
  return (DEFAULT_LISTS[page]?.[list] ?? []).map((item) => ({
    id: item.id,
    ...(item.photo ? { photo: item.photo } : {}),
    ...Object.fromEntries(
      ['nl', 'en'].map((lang) => [
        lang,
        Object.fromEntries(Object.entries(item.keys).map(([field, key]) => [field, overrides?.[lang]?.[key] ?? siteText(lang, key)])),
      ]),
    ),
  }));
}

/**
 * A card with a list whose items can be added and removed (LINKED_TEXTS
 * `list`, the backend's page lists): the card's general texts on top, then
 * a block per item with its fields (and, for a list with photos, its own
 * photo: `renderPhoto(slot)`), and one save button for the texts and the
 * list together. `photoSlots`: the slots that already hold a photo in the
 * list's photo section, so a new item never reuses one.
 */
export default function ListCard({ page, combo, texts, header, renderPhoto, photoSlots = [], onSaved, previewTarget, navKey }) {
  const { t } = useTranslation(ADMIN_NS);
  const { data: lists, error: listsError } = useSWR(`page-lists/${page}`, api.getById);
  const { data: overrides } = useSWR('page-texts', api.getById);
  const definition = lists?.lists.find((l) => l.list === combo.list);

  const groupFields = texts.groups.find((g) => g.name === combo.group)?.fields ?? [];
  const textsForm = useTextsForm(page, groupFields, onSaved);

  // The list as edited, and as last saved (to know whether it changed)
  const [items, setItems] = useState(null);
  const [savedItems, setSavedItems] = useState(null);
  const [savingList, setSavingList] = useState(false);
  const [listError, setListError] = useState(null);
  const [savedOnce, setSavedOnce] = useState(false);

  useEffect(() => {
    if (!definition || items !== null || (!definition.items && overrides === undefined)) return;
    const start = definition.items ?? defaultItems(page, combo.list, overrides);
    setItems(start);
    // A list that was never saved starts as unchanged: it's first stored
    // when something in it changes
    setSavedItems(start);
  }, [definition, overrides, items, page, combo.list]);

  const listChanged = items !== null && snapshot(items) !== snapshot(savedItems);
  useUnsaved(listChanged);
  const fields = definition?.fields ?? [];
  const withPhotos = Boolean(definition?.photoSection);

  const update = (next) => {
    setSavedOnce(false);
    setItems(next);
  };

  const setText = (id, field, values) =>
    update(items.map((item) => (item.id === id ? { ...item, nl: { ...item.nl, [field]: values.nl }, en: { ...item.en, [field]: values.en } } : item)));

  const add = () => {
    const empty = Object.fromEntries(fields.map((f) => [f.field, '']));
    // A photo slot no item or stored photo uses yet
    const photo = withPhotos ? Math.max(0, ...photoSlots, ...items.map((i) => i.photo ?? 0)) + 1 : undefined;
    update([...items, { id: newId(), ...(withPhotos ? { photo } : {}), nl: { ...empty }, en: { ...empty } }]);
  };

  const remove = (id) => update(items.filter((item) => item.id !== id));

  // One save for both: the general texts and the list
  const save = async () => {
    setListError(null);
    setSavedOnce(false);
    if (textsForm.changed.length) await textsForm.save();
    if (listChanged) {
      setSavingList(true);
      try {
        const result = await api.put(`page-lists/${page}/${combo.list}`, { arg: { items } });
        setItems(result.items);
        setSavedItems(result.items);
        await onSaved?.();
      } catch (err) {
        setListError(err);
        setSavingList(false);
        return;
      }
      setSavingList(false);
    }
    setSavedOnce(true);
  };

  const form = {
    save,
    saving: textsForm.saving || savingList,
    changed: [...textsForm.changed, ...(listChanged ? ['list'] : [])],
    saved: savedOnce || (textsForm.saved && !listChanged),
    error: listError || textsForm.error || listsError,
  };

  const full = items !== null && definition && items.length >= definition.max;

  return (
    <section data-preview={previewTarget} data-nav={navKey} className="@container rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      {header}
      <TextFields fields={groupFields} form={textsForm} sideBySide={combo.sideBySide} />

      <div className="mt-6 grid gap-4 @lg:grid-cols-2 @4xl:grid-cols-3">
        {(items ?? []).map((item, i) => {
          const itemFields = fields.map((f) => ({ key: `${item.id}:${f.field}`, field: f.field, multiline: f.multiline }));
          const itemForm = {
            values: Object.fromEntries(fields.map((f) => [`${item.id}:${f.field}`, { nl: item.nl?.[f.field] ?? '', en: item.en?.[f.field] ?? '' }])),
            saving: form.saving,
            setField: (key, values) => setText(item.id, key.slice(item.id.length + 1), values),
          };

          return (
            // A card per item, on a slightly lighter background (like the
            // parts of a combined card)
            <div key={item.id} className="@container flex flex-col gap-4 rounded-item bg-neutral-50 admin-dark:bg-white/5 p-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold">{t(`pages.lists.${combo.list}.item`, { number: i + 1 })}</h4>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  disabled={form.saving}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${dangerClass}`}
                >
                  <Trash2 className="size-3.5" />
                  {t('pages.lists.remove')}
                </button>
              </div>
              {withPhotos && item.photo && renderPhoto?.(item.photo)}
              <TextFields fields={itemFields} form={itemForm} sideBySide={combo.sideBySide} resettable={false} />
            </div>
          );
        })}

        {items !== null && (
          <button
            type="button"
            onClick={add}
            disabled={full || form.saving}
            className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-item border-2 border-dashed border-neutral-200 admin-dark:border-neutral-700 p-4 text-sm font-semibold text-neutral-500 admin-dark:text-neutral-400 transition hover:border-gold-300 hover:text-gold-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="size-5" />
            {full ? t('pages.lists.full', { max: definition.max }) : t(`pages.lists.${combo.list}.add`)}
          </button>
        )}
      </div>

      {listChanged && <p className="mt-4 text-center text-sm text-neutral-500 admin-dark:text-neutral-400">{t('pages.lists.unsaved')}</p>}
      <TextsSaveBar form={form} />
    </section>
  );
}
