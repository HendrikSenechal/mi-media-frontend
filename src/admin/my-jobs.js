import { useCallback, useState } from 'react';
import { useSWRConfig } from 'swr';
import { useTranslation } from 'react-i18next';
import * as api from './api/index.js';
import { useConfirm } from './contexts/confirm.js';
import { ADMIN_NS } from './i18n/index.js';

// Your own jobs (Mijn opdrachten): the ones you're asked to do wait for your
// answer. Available: you do it, and who assigned you hears so. Not
// available: you're taken off it, and they hear that too.

/** Whether a job's last period is over. */
export const isPast = (job) => {
  const end = job.periods.at(-1)?.endAt;
  return Boolean(end) && new Date(end) < new Date();
};

/**
 * Answering a job: `respond(job, true)` says you're available,
 * `respond(job, false)` (after a confirm) that you're not. Returns whether
 * it went through; `busy` and `error` for the buttons.
 */
export function useRespond() {
  const { t } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  const respond = useCallback(
    async (job, accept) => {
      if (!accept && !(await confirm({ message: t(job.response === 'accepted' ? 'myJobs.withdrawConfirm' : 'myJobs.declineConfirm', { title: job.title }), confirmLabel: t('myJobs.decline') }))) return false;
      setBusy(job.id);
      setError(null);
      try {
        await api.post(`my-assignments/${job.id}/${accept ? 'accept' : 'decline'}`, { arg: {} });
        await mutate((key) => typeof key === 'string' && (key.startsWith('my-assignments') || key.startsWith('commissions') || key === 'notifications'), undefined, { revalidate: true });
        return true;
      } catch (err) {
        setError(err);
        return false;
      } finally {
        setBusy(null);
      }
    },
    [confirm, mutate, t],
  );

  return { respond, busy, error };
}
