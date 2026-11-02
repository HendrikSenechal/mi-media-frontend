import { useCallback, useEffect, useRef, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { ConfirmContext } from './confirm.js';

const secondaryClass =
  'cursor-pointer rounded-full border border-neutral-300 admin-dark:border-neutral-600 px-5 py-2 font-semibold transition hover:bg-neutral-100 admin-dark:hover:bg-white/10';
const dangerClass =
  'cursor-pointer rounded-full bg-red-600 px-5 py-2 font-bold text-white transition hover:bg-red-700';
const primaryClass =
  'cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400';

// The question, with Cancel (focused, so Enter doesn't delete by accident)
// and the action; Escape or a click outside cancels
function ConfirmDialog({ message, confirmLabel, danger, onAnswer }) {
  const { t } = useTranslation(ADMIN_NS);
  const cancelRef = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onAnswer(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [onAnswer]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onAnswer(false)}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-message"
        className="admin-menu-in flex w-full max-w-md flex-col gap-5 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-xl"
      >
        <div className="flex items-start gap-4">
          {danger && (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 admin-dark:bg-red-950/40 admin-dark:text-red-400">
              <TriangleAlert className="size-5" />
            </span>
          )}
          <p id="confirm-message" className="self-center">{message}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-3">
          <button ref={cancelRef} type="button" onClick={() => onAnswer(false)} className={secondaryClass}>
            {t('common.cancel')}
          </button>
          <button type="button" onClick={() => onAnswer(true)} className={danger ? dangerClass : primaryClass}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Gives the screens inside it `useConfirm()`, the webapp's own confirm dialog. */
export function ConfirmProvider({ children }) {
  // The open question and the promise waiting for its answer
  const [question, setQuestion] = useState(null);

  const confirm = useCallback(
    ({ message, confirmLabel, danger = true }) =>
      new Promise((resolve) => setQuestion({ message, confirmLabel, danger, resolve })),
    [],
  );

  const answer = useCallback((yes) => {
    setQuestion((open) => {
      open?.resolve(yes);
      return null;
    });
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {question && <ConfirmDialog message={question.message} confirmLabel={question.confirmLabel} danger={question.danger} onAnswer={answer} />}
    </ConfirmContext.Provider>
  );
}
