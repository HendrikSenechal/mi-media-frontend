import { createContext, useCallback, useContext, useEffect, useId, useState } from 'react';

export const UnsavedContext = createContext();

/**
 * Warns before leaving the screen (another page, back, a reload) while this
 * form has edits that aren't saved: `dirty`. Returns `allowLeave`, to call
 * right before going on after saving.
 */
export function useUnsaved(dirty) {
  const { report } = useContext(UnsavedContext);
  const id = useId();
  useEffect(() => {
    report(id, dirty);
    return () => report(id, false);
  }, [report, id, dirty]);
  return useCallback(() => report(id, false), [report, id]);
}

/**
 * The same for a form's `values`: edits are what differs from the values it
 * started with. `rebase` changes that start: `rebase(() => values)` after
 * saving, or `rebase((start) => …)` for something that was filled in.
 */
export function useUnsavedValues(values) {
  const [start, setStart] = useState(() => JSON.stringify(values));
  const allowLeave = useUnsaved(JSON.stringify(values) !== start);
  const rebase = useCallback((change) => setStart((current) => JSON.stringify(change(JSON.parse(current)))), []);
  return { allowLeave, rebase };
}

/** Asks first when there are unsaved edits: `if (!(await confirmLeave())) return;` */
export const useConfirmLeave = () => useContext(UnsavedContext).confirmLeave;
