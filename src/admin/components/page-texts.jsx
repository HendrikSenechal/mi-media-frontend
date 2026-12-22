import { CircleCheck, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ErrorMessage from './error-message.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { TEXT_LANGS as LANGS, textGroupLabel, useTextsForm } from './page-texts-data.js';
// The texts the site ships with: shown as the placeholder of each field
import siteNl from '../../i18n/locales/nl.json';
import siteEn from '../../i18n/locales/en.json';
import { GREEN_TEXT } from '../tones.js';

const SITE_TEXTS = { nl: siteNl, en: siteEn };
const defaultText = (lang, key) => key.split('.').reduce((node, part) => node?.[part], SITE_TEXTS[lang]) ?? '';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition placeholder:text-neutral-400 focus:border-gold-300 disabled:bg-neutral-100 admin-dark:disabled:bg-neutral-900';

// One text in both languages. An empty field shows (and saves as) the
// site's own text, which is its placeholder. The two languages sit next to
// each other when there's room (see below), under each other otherwise.
// `resettable`: the reset link that empties it again (not for list items,
// which have no default to go back to)
function TextField({ field, values, onChange, disabled, sideBySide = false, resettable = true }) {
  const { t } = useTranslation(ADMIN_NS);
  const edited = LANGS.some((lang) => values[lang]);
  const Input = field.multiline ? 'textarea' : 'input';

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">{t(`pages.texts.fields.${field.field}`, { defaultValue: field.field })}</span>
        {edited && resettable && (
          <button
            type="button"
            onClick={() => onChange({ nl: '', en: '' })}
            disabled={disabled}
            className="flex cursor-pointer items-center gap-1 text-xs text-neutral-500 admin-dark:text-neutral-400 transition hover:text-gold-300"
          >
            <RotateCcw className="size-3" />
            {t('pages.texts.reset')}
          </button>
        )}
      </div>
      {/* Next to each other when the text area is wide (from 768px, like a
          full-width section); `sideBySide` (the social posts) already from
          320px. Under each other when it's narrower (container query). */}
      {field.shared ? (
        // One value for both languages (an e-mail address, a link)
        <label className="relative block">
          <span className="pointer-events-none absolute top-2 right-2 rounded bg-neutral-100 admin-dark:bg-neutral-700 px-1.5 py-0.5 text-[10px] font-bold uppercase text-neutral-500 admin-dark:text-neutral-300">
            {t('pages.texts.sharedHint')}
          </span>
          <input
            value={values.nl}
            onChange={(e) => onChange({ nl: e.target.value, en: e.target.value })}
            placeholder={defaultText('nl', field.key)}
            disabled={disabled}
            aria-label={t(`pages.texts.fields.${field.field}`, { defaultValue: field.field })}
            className={`${inputClass} pr-40`}
          />
        </label>
      ) : (
        <div className={`grid gap-2 ${sideBySide ? '@xs:grid-cols-2' : '@3xl:grid-cols-2'}`}>
          {LANGS.map((lang) => (
            <label key={lang} className="relative block">
              <span className="pointer-events-none absolute top-2 right-2 rounded bg-neutral-100 admin-dark:bg-neutral-700 px-1.5 py-0.5 text-[10px] font-bold uppercase text-neutral-500 admin-dark:text-neutral-300">
                {lang}
              </span>
              <Input
                value={values[lang]}
                onChange={(e) => onChange({ ...values, [lang]: e.target.value })}
                placeholder={defaultText(lang, field.key)}
                disabled={disabled}
                aria-label={`${t(`pages.texts.fields.${field.field}`, { defaultValue: field.field })} (${lang.toUpperCase()})`}
                {...(field.multiline ? { rows: 6 } : {})}
                className={`${inputClass} pr-10 ${field.multiline ? 'resize-y' : ''}`}
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

/** The fields for `fields`, filled from and saved through `form` (useTextsForm). */
export function TextFields({ fields, form, sideBySide = false, resettable = true }) {
  return (
    <div className="flex flex-col gap-5">
      {fields.map((field) => (
        <TextField
          key={field.key}
          field={field}
          values={form.values[field.key]}
          disabled={form.saving}
          onChange={(next) => form.setField(field.key, next)}
          sideBySide={sideBySide}
          resettable={resettable}
        />
      ))}
    </div>
  );
}

/** Error, the save button of `form` and its "saved" note, centred at the bottom. */
export function TextsSaveBar({ form }) {
  const { t } = useTranslation(ADMIN_NS);

  return (
    <>
      {form.error && <div className="mt-5"><ErrorMessage error={form.error} /></div>}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          onClick={form.save}
          disabled={form.saving || form.changed.length === 0}
          className="cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {form.saving ? t('settings.saving') : t('pages.texts.save')}
        </button>
        {form.saved && form.changed.length === 0 && (
          <span className={`flex items-center gap-1.5 text-sm ${GREEN_TEXT}`} role="status">
            <CircleCheck className="size-4" />
            {t('pages.texts.saved')}
          </span>
        )}
      </div>
    </>
  );
}

/**
 * The texts of one part of the page (a tile, "general"), saved together.
 * In its own card, or `bare` (no card or title) inside another card, like
 * a landing tile next to its photo.
 */
export function TextGroupForm({ page, group, fields, onSaved, bare = false, previewTarget }) {
  const { t } = useTranslation(ADMIN_NS);
  const form = useTextsForm(page, fields, onSaved);

  const body = (
    <>
      <TextFields fields={fields} form={form} />
      <TextsSaveBar form={form} />
    </>
  );

  if (bare) return <div className="@container">{body}</div>;

  return (
    <section data-preview={previewTarget} data-nav={group} className="@container rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-bold">{textGroupLabel(t, page, group)}</h3>
      {body}
    </section>
  );
}

/**
 * The texts of a page that aren't shown with its photos, under them (no
 * header of their own): one card per group of texts, except the groups in `exclude` (shown elsewhere, like the
 * landing tiles next to their photos). `texts` comes from usePageTexts.
 * Renders nothing when there's nothing left to show.
 */
// `previewTarget(group)`: where that group's texts are on the page (see
// the data-preview attribute in pages-page.jsx)
// `only`: just these groups (shown elsewhere on the page than the rest)
export default function PageTexts({ page, texts, exclude = [], only, previewTarget, onSaved }) {
  const groups = texts.groups.filter((g) => !exclude.includes(g.name) && (!only || only.includes(g.name)));

  if (texts.missing || (!texts.error && groups.length === 0)) return null;

  return (
    <div className="flex flex-col gap-4">
      {texts.error && <ErrorMessage error={texts.error} />}

      {groups.map((group) => (
        <TextGroupForm
          key={`${page}-${group.name}`}
          page={page}
          group={group.name}
          fields={group.fields}
          previewTarget={previewTarget?.(group.name)}
          onSaved={onSaved}
        />
      ))}
    </div>
  );
}
