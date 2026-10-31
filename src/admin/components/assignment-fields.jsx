import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import LocationPicker from './location-picker.jsx';
import PeriodsEditor from './periods-editor.jsx';
import { ASSIGNMENT_STATUSES } from '../commissions.js';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300';
const selectClass =
  'w-full cursor-pointer rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-2 outline-none transition focus:border-gold-300';

function Field({ id, label, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-neutral-500 admin-dark:text-neutral-400">{hint}</p>}
    </div>
  );
}

/**
 * One assignment: what, status, where, price, invoiced, and its days.
 * `contract` shows the per-assignment invoicing (projects invoice as a whole).
 */
export default function AssignmentFields({ values, onChange, contract, rateAmount, idPrefix = 'assignment' }) {
  const { t } = useTranslation(ADMIN_NS);
  const set = (key) => (e) => onChange({ ...values, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <div className="flex flex-col gap-4">
      <Field id={`${idPrefix}-title`} label={t('commissions.fields.assignmentTitle')}>
        <input id={`${idPrefix}-title`} value={values.title} onChange={set('title')} maxLength={255} placeholder={t('commissions.assignmentTitleHint')} className={inputClass} />
      </Field>
      <Field id={`${idPrefix}-description`} label={t('commissions.fields.description')}>
        <textarea id={`${idPrefix}-description`} rows={3} value={values.description} onChange={set('description')} maxLength={5000} className={`${inputClass} resize-y`} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${idPrefix}-status`} label={t('commissions.fields.status')}>
          <select id={`${idPrefix}-status`} value={values.status} onChange={set('status')} className={selectClass}>
            {ASSIGNMENT_STATUSES.map((status) => (
              <option key={status} value={status} className="bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white">
                {t(`commissions.assignmentStatuses.${status}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field
          id={`${idPrefix}-amount`}
          label={t('commissions.fields.amount')}
          hint={contract && rateAmount ? t('commissions.amountHintRate', { rate: rateAmount }) : t('commissions.amountHint')}
        >
          <input id={`${idPrefix}-amount`} type="number" min="0" step="0.01" value={values.amount} onChange={set('amount')} className={inputClass} />
        </Field>
      </div>
      <Field id={`${idPrefix}-location`} label={t('commissions.fields.location')}>
        <LocationPicker value={values.location} onChange={(location) => onChange({ ...values, location })} />
      </Field>
      {contract && (
        <Field id={`${idPrefix}-invoiced`} label={t('commissions.fields.invoicedAt')} hint={t('commissions.invoicedHint')}>
          <input id={`${idPrefix}-invoiced`} type="date" value={values.invoicedAt} onChange={set('invoicedAt')} className={inputClass} />
        </Field>
      )}
      <div>
        <p className="mb-2 text-sm font-semibold">{t('commissions.fields.periods')}</p>
        <PeriodsEditor periods={values.periods} onChange={(periods) => onChange({ ...values, periods })} />
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={values.isActive} onChange={set('isActive')} className="size-4 accent-gold-300" />
        {t('commissions.fields.assignmentActive')}
      </label>
    </div>
  );
}
