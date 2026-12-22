import { useState } from 'react';
import useSWR from 'swr';
import { RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { useAuth } from '../contexts/auth.js';
import { ADMIN_NS } from '../i18n/index.js';
import ErrorMessage from './error-message.jsx';
import Loader from './loader.jsx';
import { useConfirm } from '../contexts/confirm.js';
import { useUnsaved } from '../contexts/unsaved.js';

// The backend's limits
const MAX_NOTES = 1000;
const MAX_EXAMPLES = 10;
const MAX_EXAMPLE = 255;

const fieldClass =
  'w-full resize-y rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 text-sm outline-none transition focus:border-gold-300';

const toLines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);

// One language's notes and examples
function StyleForm({ language, style, onSaved }) {
  const { t } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const [notes, setNotes] = useState(style.notes);
  const [examples, setExamples] = useState(style.examples.join('\n'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const lines = toLines(examples);
  const tooMany = lines.length > MAX_EXAMPLES;
  const tooLong = lines.some((line) => line.length > MAX_EXAMPLE);
  const changed = notes !== style.notes || examples !== style.examples.join('\n');
  useUnsaved(changed);

  const run = async (request) => {
    setBusy(true);
    setError(null);
    try {
      const styles = await request();
      onSaved(styles);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const save = (e) => {
    e.preventDefault();
    run(() => api.put(`ai/style/${language}`, { arg: { notes, examples: lines } }));
  };

  const reset = async () => {
    if (!(await confirm({ message: t('aiStyle.resetConfirm'), confirmLabel: t('aiStyle.reset') }))) return;
    run(async () => (await api.axios.delete(`ai/style/${language}`)).data);
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h3 className="font-semibold">{t(`pages.alt.${language}`)}</h3>
        {style.isDefault && (
          <span className="rounded-full bg-neutral-100 admin-dark:bg-white/10 px-2 py-0.5 text-[11px] font-medium">{t('aiStyle.default')}</span>
        )}
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-semibold">{t('aiStyle.notes')}</span>
        <textarea rows={7} maxLength={MAX_NOTES} value={notes} onChange={(e) => setNotes(e.target.value)} disabled={busy} className={fieldClass} />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-semibold">{t('aiStyle.examples')}</span>
        <textarea rows={5} value={examples} onChange={(e) => setExamples(e.target.value)} disabled={busy} className={fieldClass} />
        <span className={`mt-1 block text-xs ${tooMany || tooLong ? 'text-amber-600 admin-dark:text-amber-400' : 'text-neutral-500 admin-dark:text-neutral-400'}`}>
          {tooMany
            ? t('aiStyle.tooMany', { count: MAX_EXAMPLES })
            : tooLong
              ? t('aiStyle.tooLong', { count: MAX_EXAMPLE })
              : t('aiStyle.examplesHint', { count: lines.length, max: MAX_EXAMPLES })}
        </span>
      </label>

      {error && <ErrorMessage error={error} />}

      <div className="flex flex-wrap justify-end gap-2">
        {!style.isDefault && (
          <button
            type="button"
            onClick={reset}
            disabled={busy}
            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60"
          >
            <RotateCcw className="size-3.5" />
            {t('aiStyle.reset')}
          </button>
        )}
        <button
          type="submit"
          disabled={busy || !changed || tooMany || tooLong}
          className="cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? t('settings.saving') : t('aiStyle.save')}
        </button>
      </div>
    </form>
  );
}

/**
 * The alt text helper's writing style (administrators only): per language a
 * few style notes and example alt texts it imitates. Until something is
 * saved, the backend's built-in style applies (shown here, marked default).
 */
export default function AiStyleCard() {
  const { t } = useTranslation(ADMIN_NS);
  const { user } = useAuth();
  const admin = user?.role === 'ADMINISTRATOR';
  const { data, error, mutate } = useSWR(admin ? 'ai/style' : null, api.getById, { revalidateOnFocus: false });

  if (!admin) return null;

  return (
    <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <h2 className="text-lg font-bold">{t('aiStyle.title')}</h2>
      <p className="mb-5 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('aiStyle.subtitle')}</p>

      {error && <ErrorMessage error={error} />}
      {!data && !error && <Loader />}
      {data && (
        <div className="grid gap-8 lg:grid-cols-2">
          {['nl', 'en'].map((language) => (
            // A fresh form after a save or reset, with the saved values
            <StyleForm
              key={`${language}:${data[language].isDefault}:${data[language].notes}:${data[language].examples.join('|')}`}
              language={language}
              style={data[language]}
              onSaved={(styles) => mutate(styles, { revalidate: false })}
            />
          ))}
        </div>
      )}
    </section>
  );
}
