import { useEffect, useRef, useState } from 'react';
import { Languages, LoaderCircle, RefreshCw, Sparkles, Trash2, Undo2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import ErrorMessage from './error-message.jsx';
import { axios } from '../api/index.js';

// Screen readers read long alt texts in one go; around 125 characters is the
// usual advice, the database allows 255
const ADVISED_LENGTH = 125;
const MAX_LENGTH = 255;

const formatSize = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);

function AltField({ id, label, value, onChange, disabled, children }) {
  const { t } = useTranslation(ADMIN_NS);
  const tooLong = value.length > ADVISED_LENGTH;

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold">{label}</label>
        <span className={`text-xs tabular-nums ${tooLong ? 'text-amber-600 admin-dark:text-amber-400' : 'text-neutral-400'}`}>
          {value.length}/{ADVISED_LENGTH}
        </span>
      </div>
      <textarea
        id={id}
        rows={5}
        maxLength={MAX_LENGTH}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full resize-none rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 disabled:bg-neutral-100 admin-dark:disabled:bg-neutral-900"
      />
      {tooLong && <p className="mt-1 text-xs text-amber-600 admin-dark:text-amber-400">{t('pages.alt.tooLong', { count: ADVISED_LENGTH })}</p>}
      {children && <div className="mt-2 flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

// A small button of the alt text helper, with a spinner while it works
function AiButton({ icon: Icon, label, title, busy, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-3 py-1 text-xs font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {busy ? <LoaderCircle className="size-3.5 animate-spin" /> : <Icon className="size-3.5" />}
      {label}
    </button>
  );
}

const OTHER = { nl: 'en', en: 'nl' };

/**
 * Everything about one photo of a page in one place: replace or remove it,
 * and its alt text in Dutch and English (what's in the photo, for screen
 * readers and search engines). The parent re-mounts it (key) when the photo
 * is replaced, so the fields start over for the new photo.
 */
export default function ImageEditDialog({ media, title, accept, progress, error, onCancel, onSaveAlt, onReplace, onRemove }) {
  const { t } = useTranslation(ADMIN_NS);
  const inputRef = useRef(null);
  const [alt, setAlt] = useState(media.alt ?? '');
  const [altEn, setAltEn] = useState(media.altEn ?? '');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  // Alt text helper: which button is working ('generate-nl', 'translate-en'
  // ...), its error, and each field's text from before the helper filled it
  const [aiBusy, setAiBusy] = useState(null);
  const [aiError, setAiError] = useState(null);
  const [before, setBefore] = useState({});
  const uploading = progress !== undefined;
  const busy = saving || uploading;
  const values = { nl: alt, en: altEn };
  const setters = { nl: setAlt, en: setAltEn };
  const isImage = media.contentType?.startsWith('image/') ?? true;
  const preview = media.variants?.find((v) => v.width >= 960)?.url ?? media.variants?.at(-1)?.url ?? media.url;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel, busy]);

  const choose = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so choosing the same file again still triggers
    if (file) onReplace(file);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      await onSaveAlt({ alt: alt.trim(), altEn: altEn.trim() });
    } catch (err) {
      setSaveError(err);
      setSaving(false);
    }
  };

  // Typing in a field drops its undo
  const edit = (language) => (value) => {
    setters[language](value);
    setBefore((prev) => ({ ...prev, [language]: undefined }));
  };

  const runAi = async (key, target, request) => {
    setAiBusy(key);
    setAiError(null);
    try {
      const { data } = await request();
      setBefore((prev) => ({ ...prev, [target]: values[target] }));
      setters[target](data.text);
    } catch (err) {
      const status = err?.response?.status;
      setAiError(status === 429 ? t('pages.alt.ai.limit') : status === 503 ? t('pages.alt.ai.unavailable') : t('pages.alt.ai.error'));
    } finally {
      setAiBusy(null);
    }
  };

  // A new alt text from the photo, what's in the field now (names, place,
  // photographer or a draft) and the other field
  const generate = (language) =>
    runAi(`generate-${language}`, language, () =>
      axios.post('/ai/alt-text', { mediaId: media.id, language, notes: values[language], otherText: values[OTHER[language]] }),
    );

  // This field's text into the other language, in the other field
  const translate = (from) =>
    runAi(`translate-${from}`, OTHER[from], () => axios.post('/ai/alt-text/translate', { language: OTHER[from], text: values[from] }));

  const undo = (language) => {
    setters[language](before[language]);
    setBefore((prev) => ({ ...prev, [language]: undefined }));
  };

  const aiButtons = (language) => (
    <>
      {isImage && (
        <AiButton
          icon={Sparkles}
          label={t('pages.alt.ai.generate')}
          title={t('pages.alt.ai.generateHint')}
          busy={aiBusy === `generate-${language}`}
          disabled={busy || aiBusy !== null}
          onClick={() => generate(language)}
        />
      )}
      <AiButton
        icon={Languages}
        label={t(OTHER[language] === 'en' ? 'pages.alt.ai.translateToEn' : 'pages.alt.ai.translateToNl')}
        busy={aiBusy === `translate-${language}`}
        disabled={busy || aiBusy !== null || !values[language].trim()}
        onClick={() => translate(language)}
      />
      {before[language] !== undefined && (
        <AiButton icon={Undo2} label={t('pages.alt.ai.undo')} disabled={busy || aiBusy !== null} onClick={() => undo(language)} />
      )}
    </>
  );

  const secondary =
    'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}>
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="image-dialog-title"
        className="admin-menu-in flex max-h-full w-full max-w-2xl lg:max-w-6xl flex-col overflow-y-auto rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-xl"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="image-dialog-title" className="text-lg font-bold">{t('pages.edit.title')}</h2>
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{title}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label={t('common.cancel')}
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-500 admin-dark:text-neutral-400 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          {/* The photo, its file details, replace and remove */}
          <div className="flex flex-col gap-3">
            <div className="relative overflow-hidden rounded-item bg-neutral-100 admin-dark:bg-neutral-900">
              <img src={preview} alt="" className="aspect-4/3 w-full object-contain" />
              {uploading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 admin-dark:bg-neutral-900/80 px-6">
                  <span className="text-sm font-semibold">{t('pages.uploading', { percent: progress })}</span>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 admin-dark:bg-neutral-700">
                    <div className="h-full bg-gold-300 transition-[width]" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              )}
            </div>
            <p className="truncate text-xs text-neutral-500 admin-dark:text-neutral-400" title={media.originalName}>
              {media.originalName} · {formatSize(media.sizeBytes)}
              {media.width && media.height ? ` · ${media.width} × ${media.height}` : ''}
            </p>
            <div className="flex flex-wrap gap-2">
              <input ref={inputRef} type="file" accept={accept} onChange={choose} className="hidden" />
              <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className={`${secondary} hover:bg-neutral-100 admin-dark:hover:bg-white/10`}>
                <RefreshCw className="size-4" />
                {t('pages.edit.replace')}
              </button>
              <button
                type="button"
                onClick={onRemove}
                disabled={busy}
                className={`${secondary} text-neutral-600 admin-dark:text-neutral-300 hover:border-red-200 admin-dark:hover:border-red-900 hover:bg-red-50 admin-dark:hover:bg-red-950/40 hover:text-red-600 admin-dark:hover:text-red-400`}
              >
                <Trash2 className="size-4" />
                {t('pages.edit.remove')}
              </button>
            </div>
          </div>

          {/* Alt text */}
          <div className="flex flex-col gap-4">
            <h3 className="font-semibold">{t('pages.alt.title')}</h3>
            {/* Next to each other on desktop */}
            <div className="grid gap-4 lg:grid-cols-2">
              <AltField id="alt-nl" label={t('pages.alt.nl')} value={alt} onChange={edit('nl')} disabled={busy || aiBusy !== null}>
                {aiButtons('nl')}
              </AltField>
              <AltField id="alt-en" label={t('pages.alt.en')} value={altEn} onChange={edit('en')} disabled={busy || aiBusy !== null}>
                {aiButtons('en')}
              </AltField>
            </div>
            {isImage && <p className="text-xs text-neutral-500 admin-dark:text-neutral-400">{t('pages.alt.ai.tip')}</p>}
            {aiError && <ErrorMessage error={aiError} />}
          </div>
        </div>

        {(error || saveError) && <div className="mt-4"><ErrorMessage error={saveError ?? error} /></div>}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="cursor-pointer rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-5 py-2 font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            disabled={busy}
            className="cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70"
          >
            {saving ? t('settings.saving') : t('pages.alt.save')}
          </button>
        </div>
      </form>
    </div>
  );
}
