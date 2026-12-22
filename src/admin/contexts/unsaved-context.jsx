import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useBlocker } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { useConfirm } from './confirm.js';
import { UnsavedContext } from './unsaved.js';

// Signing out, or a session that ended: the edits can't be saved any more
const LOGIN = /^\/[^/]+\/login\/?$/;

/**
 * Keeps track of the forms with unsaved edits and asks before leaving them:
 * in the webapp's own dialog for another page or the back button, in the
 * browser's for a reload or closing the tab (which can't be replaced).
 * One for the whole webapp: the router takes a single blocker at a time.
 */
export function UnsavedProvider({ children }) {
  const { t } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const dirty = useRef(new Set());

  const report = useCallback((id, isDirty) => {
    if (isDirty) dirty.current.add(id);
    else dirty.current.delete(id);
  }, []);

  const ask = useCallback(
    () => confirm({ message: t('common.unsaved'), confirmLabel: t('common.leave'), cancelLabel: t('common.stay') }),
    [confirm, t],
  );
  const confirmLeave = useCallback(async () => dirty.current.size === 0 || ask(), [ask]);

  const blocker = useBlocker(
    useCallback(
      ({ currentLocation, nextLocation }) =>
        dirty.current.size > 0 &&
        !LOGIN.test(nextLocation.pathname) &&
        (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search),
      [],
    ),
  );
  // Back pressed again while it asks: the answer is for the last one
  const latest = useRef(blocker);
  const asking = useRef(false);
  useEffect(() => {
    latest.current = blocker;
    if (blocker.state !== 'blocked' || asking.current) return;
    asking.current = true;
    ask().then((leave) => {
      asking.current = false;
      if (latest.current.state !== 'blocked') return;
      if (leave) latest.current.proceed();
      else latest.current.reset();
    });
  }, [blocker, ask]);

  useEffect(() => {
    const onBeforeUnload = (event) => {
      if (dirty.current.size > 0) event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  const value = useMemo(() => ({ report, confirmLeave }), [report, confirmLeave]);
  return <UnsavedContext.Provider value={value}>{children}</UnsavedContext.Provider>;
}
