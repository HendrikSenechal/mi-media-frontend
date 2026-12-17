import useSWR from 'swr';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { useAuth } from '../contexts/auth.js';
import { canAssign } from '../roles.js';
import { ADMIN_NS } from '../i18n/index.js';
import { invalidProps } from '../validation.js';
import Field from './field.jsx';
import PeriodsEditor from './periods-editor.jsx';
import { ASSIGNMENT_TYPES, ASSIGNMENT_TYPE_ICONS, stepsOf, today } from '../commissions.js';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const disabledClass = 'disabled:cursor-not-allowed disabled:opacity-60';
const selectClass =
  'w-full cursor-pointer rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-2 outline-none transition focus:border-gold-300';
const optionClass = 'bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white';

/**
 * One assignment: what kind, who does it, status, price, and its days. On a
 * desktop the days get a column of their own, as high as the other one,
 * scrolling when there are more.
 */
export default function AssignmentFields({ values, onChange, errors = {}, idPrefix = 'assignment' }) {
  const { t } = useTranslation(ADMIN_NS);
  const { data: employees } = useSWR('commissions/employees', api.getAll);
  // Only administrators and managers put someone on a job
  const { user } = useAuth();
  const assigns = canAssign(user?.role);
  const set = (key) => (e) => onChange({ ...values, [key]: e.target.value });

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:gap-8">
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
                  // A step the new kind doesn't have (a photo's colour grade) becomes the edit
                  onClick={() => onChange({ ...values, type, status: values.status === 'cancelled' || stepsOf(type).includes(values.status) ? values.status : 'edited' })}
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
        <Field id={`${idPrefix}-title`} label={t('commissions.fields.assignmentTitle')} error={errors.title}>
          <input id={`${idPrefix}-title`} {...invalidProps(`${idPrefix}-title`, errors.title)} value={values.title} onChange={set('title')} maxLength={255} placeholder={t('commissions.assignmentTitleHint')} className={inputClass} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${idPrefix}-employee`} label={t('commissions.fields.employee')} hint={assigns ? t('commissions.employeeAskedHint') : t('commissions.employeeOnlyManagers')}>
            <select id={`${idPrefix}-employee`} value={values.employeeId} onChange={set('employeeId')} disabled={!assigns} className={`${selectClass} disabled:cursor-not-allowed disabled:opacity-60`}>
              <option value="" className={optionClass}>{t('commissions.noEmployeeYet')}</option>
              {employees?.map((employee) => (
                <option key={employee.id} value={employee.id} className={optionClass}>
                  {employee.name} {employee.lastname}
                </option>
              ))}
            </select>
          </Field>
          <Field id={`${idPrefix}-status`} label={t('commissions.fields.step')}>
            <select id={`${idPrefix}-status`} value={values.status} onChange={set('status')} className={selectClass}>
              {[...stepsOf(values.type), 'cancelled'].map((status) => (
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
          <Field id={`${idPrefix}-amount`} label={t('commissions.fields.amount')} hint={t('commissions.amountHint')} error={errors.amount}>
            <input id={`${idPrefix}-amount`} {...invalidProps(`${idPrefix}-amount`, errors.amount)} type="number" min="0" step="0.01" value={values.amount} onChange={set('amount')} className={inputClass} />
          </Field>
          {/* What the one doing it gets: set by administrators and managers */}
          <Field id={`${idPrefix}-fee`} label={t('commissions.fields.fee')} hint={assigns ? t('commissions.feeHint') : t('commissions.feeOnlyManagers')} error={errors.fee}>
            <input id={`${idPrefix}-fee`} {...invalidProps(`${idPrefix}-fee`, errors.fee)} type="number" min="0" step="0.01" value={values.fee} onChange={set('fee')} disabled={!assigns} className={`${inputClass} ${disabledClass}`} />
          </Field>
        </div>
        {assigns && values.fee !== '' && values.fee !== null && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={`${idPrefix}-fee-paid`} label={t('commissions.fields.feePaidAt')} hint={t('commissions.feePaidHint')} error={errors.feePaidAt}>
              <input id={`${idPrefix}-fee-paid`} {...invalidProps(`${idPrefix}-fee-paid`, errors.feePaidAt)} type="date" max={today()} value={values.feePaidAt} onChange={set('feePaidAt')} className={inputClass} />
            </Field>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${idPrefix}-delivery`} label={t('commissions.fields.deliveryDue')} hint={t('commissions.deliveryHint')} error={errors.deliveryDue}>
            <input id={`${idPrefix}-delivery`} {...invalidProps(`${idPrefix}-delivery`, errors.deliveryDue)} type="date" value={values.deliveryDue} onChange={set('deliveryDue')} className={inputClass} />
          </Field>
          <Field id={`${idPrefix}-deliverables`} label={t('commissions.fields.deliverables')} hint={t(`commissions.deliverablesHint.${values.type}`)} error={errors.deliverables}>
            <input id={`${idPrefix}-deliverables`} {...invalidProps(`${idPrefix}-deliverables`, errors.deliverables)} type="number" min="1" max="32767" step="1" value={values.deliverables} onChange={set('deliverables')} className={inputClass} />
          </Field>
        </div>
      </div>
      <div className="flex flex-col">
        <p className="mb-2 text-sm font-semibold">{t('commissions.fields.periods')}</p>
        {/* Out of the flow on a desktop, so the other column sets the height */}
        <div className="relative lg:min-h-64 lg:flex-1">
          <div className="lg:absolute lg:inset-0 lg:-m-1 lg:overflow-y-auto lg:p-1 lg:pr-3">
            <PeriodsEditor periods={values.periods} onChange={(periods) => onChange({ ...values, periods })} errors={errors} idPrefix={idPrefix} />
          </div>
        </div>
      </div>
    </div>
  );
}
