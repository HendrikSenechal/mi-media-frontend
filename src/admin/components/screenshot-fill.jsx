import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, Sparkles, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { ADMIN_NS } from '../i18n/index.js';
import ErrorMessage from './error-message.jsx';

// As many as the backend takes
const MAX_SCREENSHOTS = 8;

/**
 * Screenshots of a conversation with the client (a chat, an email) read by
 * the AI agent, to fill in the new commission: pick them, drop them on it
 * or paste them (Ctrl+V). `onRead` gets what was read; the form fills its
 * fields and shows what it couldn't. Nothing is saved yet.
 */
export default function ScreenshotFill({ onRead }) {
  const { t } = useTranslation(ADMIN_NS);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const add = (list) => {
    const images = [...list].filter((file) => file.type.startsWith('image/'));
    if (images.length) setFiles((current) => [...current, ...images].slice(0, MAX_SCREENSHOTS));
  };

  // A small picture of each, freed again when they change
  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  // Pasted screenshots, anywhere on the page (not into a text field)
  useEffect(() => {
    const onPaste = (event) => {
      const pasted = [...(event.clipboardData?.files ?? [])].filter((file) => file.type.startsWith('image/'));
      if (!pasted.length) return;
      event.preventDefault();
      add(pasted);
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, []);

  const read = async () => {
    setReading(true);
    setError(null);
    try {
      const form = new FormData();
      for (const file of files) form.append('files', file);
      const result = await api.post('commissions/extract', { arg: form });
      await onRead(result);
      setFiles([]);
    } catch (err) {
      setError(err);
    } finally {
      setReading(false);
    }
  };

  return (
    <section
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        add(event.dataTransfer.files);
      }}
      className={`flex flex-col gap-4 rounded-card border-2 border-dashed p-5 transition ${dragging ? 'border-gold-300 bg-gold-300/10' : 'border-neutral-300 bg-white admin-dark:border-neutral-600 admin-dark:bg-neutral-800'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold-gradient text-(color:--admin-on-accent)">
            <Sparkles className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-bold">{t('commissions.fromScreenshots.title')}</h2>
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('commissions.fromScreenshots.hint')}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={reading || files.length >= MAX_SCREENSHOTS}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 admin-dark:border-neutral-600 admin-dark:hover:bg-white/10"
          >
            <ImagePlus className="size-4" />
            {t('commissions.fromScreenshots.pick')}
          </button>
          {files.length > 0 && (
            <button
              type="button"
              onClick={read}
              disabled={reading}
              className="flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-2 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70"
            >
              {reading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {reading ? t('commissions.fromScreenshots.reading') : t('commissions.fromScreenshots.read', { count: files.length })}
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            add(event.target.files);
            event.target.value = '';
          }}
        />
      </div>

      {previews.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {previews.map((url, index) => (
            <li key={url} className="relative">
              <img src={url} alt={t('commissions.fromScreenshots.screenshot', { number: index + 1 })} className="h-28 w-20 rounded-item border border-neutral-200 object-cover object-top admin-dark:border-neutral-700" />
              <button
                type="button"
                onClick={() => setFiles((current) => current.filter((_, other) => other !== index))}
                disabled={reading}
                aria-label={t('commissions.fromScreenshots.remove')}
                title={t('commissions.fromScreenshots.remove')}
                className="absolute -top-2 -right-2 flex size-6 cursor-pointer items-center justify-center rounded-full bg-neutral-900 text-white shadow transition hover:bg-red-600 admin-dark:bg-white admin-dark:text-neutral-900 admin-dark:hover:bg-red-500 admin-dark:hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <ErrorMessage error={error} />
    </section>
  );
}
