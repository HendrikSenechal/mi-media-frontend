import { useState } from 'react';
import useSWR from 'swr';
import { Check, Copy, ExternalLink, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from './error-message.jsx';
import { useConfirm } from '../contexts/confirm.js';
import { ADMIN_NS } from '../i18n/index.js';

// The request form (/aanvraag): a page apart from the website, sent to
// people as a link. A client's own link has their details filled in, and
// what they send lands on them here.

const secondaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:cursor-wait disabled:opacity-60';
const goldClass =
  'flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400';
const muted = 'text-neutral-500 admin-dark:text-neutral-400';

/** The form's address, or a client's own one. */
const formUrl = (token) => `${window.location.origin}/nl/aanvraag${token ? `/${token}` : ''}`;

function useCopy(text) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return [copied, copy];
}

/** A button that copies the form's general link: for anyone to fill in. */
export function CopyFormLink() {
  const { t } = useTranslation(ADMIN_NS);
  const [copied, copy] = useCopy(formUrl());
  return (
    <button type="button" onClick={copy} className={secondaryClass} title={formUrl()}>
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      {copied ? t('formLink.copied') : t('formLink.copyGeneral')}
    </button>
  );
}

/** A client's own link to the form: their details already filled in. */
export default function ClientFormLink({ clientId, inactive }) {
  const { t } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const { data, error, mutate } = useSWR(inactive ? null : `clients/${clientId}/form-link`, api.getById);
  const [renewing, setRenewing] = useState(false);
  const [renewError, setRenewError] = useState(null);
  const url = data ? formUrl(data.token) : '';
  const [copied, copy] = useCopy(url);

  const renew = async () => {
    if (!(await confirm({ message: t('formLink.renewConfirm'), confirmLabel: t('formLink.renew') }))) return;
    setRenewing(true);
    setRenewError(null);
    try {
      await mutate(await api.post(`clients/${clientId}/form-link`, { arg: {} }), { revalidate: false });
    } catch (err) {
      setRenewError(err);
    } finally {
      setRenewing(false);
    }
  };

  return (
    <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{t('formLink.title')}</h2>
          <p className={`max-w-2xl text-sm ${muted}`}>{t(inactive ? 'formLink.inactive' : 'formLink.help')}</p>
        </div>
        {data && (
          <button type="button" onClick={renew} disabled={renewing} className={secondaryClass}>
            <RefreshCw className={`size-4 ${renewing ? 'animate-spin' : ''}`} />
            {t('formLink.renew')}
          </button>
        )}
      </div>
      <ErrorMessage error={error || renewError} />
      {data && (
        <div className="flex flex-col gap-3">
          <input readOnly value={url} onFocus={(e) => e.target.select()} aria-label={t('formLink.title')} className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 font-mono text-xs outline-none admin-dark:border-neutral-600 admin-dark:bg-white/5" />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copy} className={goldClass}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? t('formLink.copied') : t('formLink.copy')}
            </button>
            <a href={url} target="_blank" rel="noreferrer" className={secondaryClass}>
              <ExternalLink className="size-4" />
              {t('formLink.open')}
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
