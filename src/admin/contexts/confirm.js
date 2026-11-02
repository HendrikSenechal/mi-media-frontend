import { createContext, useContext } from 'react';

export const ConfirmContext = createContext();

/**
 * Asks in the webapp's own dialog instead of the browser's confirm():
 * `if (!(await confirm({ message, confirmLabel }))) return;`
 */
export const useConfirm = () => useContext(ConfirmContext);
