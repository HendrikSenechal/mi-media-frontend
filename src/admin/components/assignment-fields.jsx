import useSWR from 'swr';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { ADMIN_NS } from '../i18n/index.js';
import LocationPicker from './location-picker.jsx';
import PeriodsEditor from './periods-editor.jsx';
import { ASSIGNMENT_STATUSES, ASSIGNMENT_TYPES, ASSIGNMENT_TYPE_ICONS } from '../commissions.js';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300';
const selectClass =
  'w-full cursor-pointer rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-2 outline-none transition focus:border-gold-300';
const optionClass = 'bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white';

function Field({ id, label, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-neutral-500 admin-dark:text-neutral-400">{hint}</p>}
    </div>
  );
}

/** One assignment: what kind, who does it, status, where, price, and its days. */
export default function AssignmentFields({ values, onChange, idPrefix = 'assignment' }) {
  const { t } = useTranslation(ADMIN_NS);
  const { data: employees } = useSWR('commissions/employees', api.getAll);
  const set = (key) => (e) => onChange({ ...values, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="mb-1 text-sm font-semibold">{t('commissions.fields.assignmentType')}</p>
        <div className="flex rounded-full border border-neutral-200 admin-dark:border-neutral-700 p-0.5 self-start w-fit" role="radiogroup" aria-label={t('commissions.fields.assignmentType')}>
          {ASSIGNMENT_TYPES.map((type) => {
            const Icon = ASSIGNMENT_TYPE_ICONS[type];
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={values.type === type}
                onClick={() => onChange({ ...values, type })}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  values.type === type ? 'bg-neutral-900 text-white admin-dark:bg-white admin-dark:text-neutral-900' : 'text-neutral-600 admin-dark:text-neutral-300 hover:bg-neutral-100 admin-dark:hover:bg-white/10'
                }`}
              >
                <Icon className="size-4" />
                {t(`commissions.assignmentTypes.${type}`)}
              </button>
            );
          })}
        </div>
      </div>
      <Field id={`${idPrefix}-title`} label={t('commissions.fields.assignmentTitle')}>
        <input id={`${idPrefix}-title`} value={values.title} onChange={set('title')} maxLength={255} placeholder={t('commissions.assignmentTitleHint')} className={inputClass} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${idPrefix}-employee`} label={t('commissions.fields.employee')}>
          <select id={`${idPrefix}-employee`} value={values.employeeId} onChange={set('employeeId')} className={selectClass}>
            <option value="" className={optionClass}>{t('commissions.noEmployeeYet')}</option>
            {employees?.map((employee) => (
              <option key={employee.id} value={employee.id} className={optionClass}>
                {employee.name} {employee.lastname}
              </option>
            ))}
          </select>
        </Field>
        <Field id={`${idPrefix}-status`} label={t('commissions.fields.status')}>
          <select id={`${idPrefix}-status`} value={values.status} onChange={set('status')} className={selectClass}>
            {ASSIGNMENT_STATUSES.map((status) => (
              <option key={status} value={status} className={optionClass}>
                {t(`commissions.assignmentStatuses.${status}`)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field id={`${idPrefix}-description`} label={t('commissions.fields.description')}>
        <textarea id={`${idPrefix}-description`} rows={3} value={values.description} onChange={set('description')} maxLength={5000} className={`${inputClass} resize-y`} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={`${idPrefix}-location`} label={t('commissions.fields.location')}>
          <LocationPicker value={values.location} onChange={(location) => onChange({ ...values, location })} />
        </Field>
        <Field id={`${idPrefix}-amount`} label={t('commissions.fields.amount')} hint={t('commissions.amountHint')}>
          <input id={`${idPrefix}-amount`} type="number" min="0" step="0.01" value={values.amount} onChange={set('amount')} className={inputClass} />
        </Field>
      </div>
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
