import useSWR from 'swr';
import { useTranslation } from 'react-i18next';
import { Calculator, LoaderCircle } from 'lucide-react';
import * as api from '../api/index.js';
import { useAuth } from '../contexts/auth.js';
import { canAssign } from '../roles.js';
import { ADMIN_NS } from '../i18n/index.js';
import { invalidProps } from '../validation.js';
import AnswerCard from './answer-card.jsx';
import EmployeePicker from './employee-picker.jsx';
import Field from './field.jsx';
import PeriodsEditor from './periods-editor.jsx';
import { ASSIGNMENT_TYPES, ASSIGNMENT_TYPE_ICONS, feeSuggestion, formatKm, formatMoney, stepsOf, today } from '../commissions.js';
import { hasPoint, useRoute } from '../google-maps.js';
import Select from './select.jsx';
import DateInput from './date-input.jsx';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const disabledClass = 'disabled:cursor-not-allowed disabled:opacity-60';

const nf = (lang, digits = 2) => new Intl.NumberFormat(lang === 'en' ? 'en-BE' : 'nl-BE', { maximumFractionDigits: digits });

/**
 * The fee the job suggests, from the person's rates: their hours, and the
 * route from their address to the job and back. Filled in with a click,
 * never by itself.
 */
function FeeSuggestion({ values, employee, destination, onUse }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const lang = i18n.language;
  const travel = employee?.travel;
  const fromHome = hasPoint(travel) ? travel : null;
  const { route, failed } = useRoute(fromHome, destination);
  if (!travel) return null;

  const name = employee.name;
  const routing = Boolean(fromHome && hasPoint(destination) && !route && !failed);
  const suggestion = feeSuggestion({ periods: values.periods, meters: route?.meters ?? null, hourlyRate: travel.hourlyRate, kmRate: travel.kmRate });
  const noRates = (travel.hourlyRate ?? null) === null && (travel.kmRate ?? null) === null;
  // Why there are no travel costs in it, if there aren't
  const travelNote =
    (travel.kmRate ?? null) === null
      ? null
      : !fromHome
        ? t('commissions.feeSuggestion.noAddress', { name })
        : !hasPoint(destination)
          ? t('commissions.feeSuggestion.noLocation')
          : failed
            ? t('commissions.feeSuggestion.noRoute')
            : null;
  // Filled in: the work as the fee, the kilometres as the mileage allowance
  const asValue = (amount) => (amount ? String(amount) : '');
  const same = suggestion && asValue(suggestion.work) === String(values.fee ?? '') && asValue(suggestion.travel) === String(values.travelFee ?? '');

  return (
    <div className="flex flex-wrap items-start gap-x-3 gap-y-2 rounded-item bg-neutral-50 p-3 text-sm admin-dark:bg-white/5">
      <Calculator className="mt-0.5 size-4 shrink-0 text-gold-300" />
      <div className="min-w-0 flex-1">
        {noRates ? (
          <p className="text-neutral-500 admin-dark:text-neutral-400">{t('commissions.feeSuggestion.noRates', { name })}</p>
        ) : (
          <>
            <p className="font-semibold">
              {suggestion ? t('commissions.feeSuggestion.title', { amount: formatMoney(suggestion.fee, lang) }) : t('commissions.feeSuggestion.empty')}
              {routing && <LoaderCircle className="ml-2 inline size-3.5 animate-spin text-neutral-400" />}
            </p>
            {suggestion && (
              <p className="text-xs text-neutral-500 admin-dark:text-neutral-400">
                {[
                  suggestion.hasWork && t('commissions.feeSuggestion.work', { hours: nf(lang).format(suggestion.hours), rate: formatMoney(travel.hourlyRate, lang), amount: formatMoney(suggestion.work, lang) }),
                  suggestion.hasTravel && t('commissions.feeSuggestion.travel', { km: formatKm(suggestion.km, lang), rate: formatMoney(travel.kmRate, lang), amount: formatMoney(suggestion.travel, lang) }),
                ]
                  .filter(Boolean)
                  .join(' + ')}
              </p>
            )}
            {travelNote && <p className="text-xs text-amber-700 admin-dark:text-amber-300">{travelNote}</p>}
          </>
        )}
      </div>
      {suggestion && (
        <button
          type="button"
          disabled={same || routing}
          onClick={() => onUse({ fee: asValue(suggestion.work), travelFee: asValue(suggestion.travel) })}
          className="shrink-0 cursor-pointer rounded-full border border-neutral-300 px-3 py-1 text-xs font-semibold transition hover:bg-neutral-100 disabled:cursor-default disabled:opacity-50 admin-dark:border-neutral-600 admin-dark:hover:bg-white/10"
        >
          {same ? t('commissions.feeSuggestion.used') : t('commissions.feeSuggestion.use')}
        </button>
      )}
    </div>
  );
}

/**
 * One assignment: what kind and status on the left; price, delivery, who
 * does it and their fee on the right (stacked on a small screen); its days
 * below, across both.
 */
const hasValue = (value) => value !== '' && value !== null && value !== undefined;

export default function AssignmentFields({ values, onChange, errors = {}, idPrefix = 'assignment', destination = null, saved = null }) {
  const { t } = useTranslation(ADMIN_NS);
  const { data: employees } = useSWR('commissions/employees', api.getAll);
  // Only administrators and managers put someone on a job
  const { user } = useAuth();
  const assigns = canAssign(user?.role);
  const set = (key) => (e) => onChange({ ...values, [key]: e.target.value });
  const employee = employees?.find((option) => String(option.id) === String(values.employeeId));
  // Someone who works without pay: no fee on the job (one already paid still shows)
  const unpaid = Boolean(employee?.unpaid) && !values.feePaidAt;
  const pick = (employeeId) => {
    const next = employees?.find((option) => String(option.id) === String(employeeId));
    onChange({ ...values, employeeId, ...(next?.unpaid && !values.feePaidAt ? { fee: '', travelFee: '' } : {}) });
  };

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
        <Field id={`${idPrefix}-status`} label={t('commissions.fields.step')}>
          <Select id={`${idPrefix}-status`} value={values.status} onChange={(value) => set('status')({ target: { value } })} options={[...stepsOf(values.type), 'cancelled'].map((status) => ({ value: status, label: t(`commissions.assignmentStatuses.${status}`) }))} />
        </Field>
        <Field id={`${idPrefix}-description`} label={t('commissions.fields.description')}>
          <textarea id={`${idPrefix}-description`} rows={3} value={values.description} onChange={set('description')} maxLength={5000} className={`${inputClass} resize-y`} />
        </Field>
      </div>
      <div className="flex flex-col">
        {/* The price and delivery, who does it and what they get */}
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={`${idPrefix}-amount`} label={t('commissions.fields.amount')} error={errors.amount}>
              <input id={`${idPrefix}-amount`} {...invalidProps(`${idPrefix}-amount`, errors.amount)} type="number" min="0" step="0.01" value={values.amount} onChange={set('amount')} className={inputClass} />
            </Field>
            <Field id={`${idPrefix}-delivery`} label={t('commissions.fields.deliveryDue')} error={errors.deliveryDue}>
              <DateInput id={`${idPrefix}-delivery`} {...invalidProps(`${idPrefix}-delivery`, errors.deliveryDue)} value={values.deliveryDue} onChange={set('deliveryDue')} className={inputClass} />
            </Field>
          </div>
          <Field id={`${idPrefix}-employee`} label={t('commissions.fields.employee')} hint={assigns ? undefined : t('commissions.employeeOnlyManagers')}>
            <EmployeePicker id={`${idPrefix}-employee`} value={values.employeeId} onChange={pick} employees={employees ?? []} disabled={!assigns} />
          </Field>
          <AnswerCard saved={saved} employeeId={values.employeeId} employees={employees ?? []} me={user?.id} />
          {unpaid ? (
            <p className="rounded-xl bg-neutral-100 px-3 py-2 text-sm text-neutral-600 admin-dark:bg-white/5 admin-dark:text-neutral-300">
              {t('commissions.unpaidEmployee', { name: employee.name })}
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {/* What the one doing it gets: set by administrators and managers */}
              <Field id={`${idPrefix}-fee`} label={t('commissions.fields.fee')} hint={assigns ? undefined : t('commissions.feeOnlyManagers')} error={errors.fee}>
                <input id={`${idPrefix}-fee`} {...invalidProps(`${idPrefix}-fee`, errors.fee)} type="number" min="0" step="0.01" value={values.fee} onChange={set('fee')} disabled={!assigns} className={`${inputClass} ${disabledClass}`} />
              </Field>
              <Field id={`${idPrefix}-travel-fee`} label={t('commissions.fields.travelFee')} error={errors.travelFee}>
                <input id={`${idPrefix}-travel-fee`} {...invalidProps(`${idPrefix}-travel-fee`, errors.travelFee)} type="number" min="0" step="0.01" value={values.travelFee} onChange={set('travelFee')} disabled={!assigns} className={`${inputClass} ${disabledClass}`} />
              </Field>
              {assigns && (hasValue(values.fee) || hasValue(values.travelFee)) && (
                <Field id={`${idPrefix}-fee-paid`} label={t('commissions.fields.feePaidAt')} error={errors.feePaidAt}>
                  <DateInput id={`${idPrefix}-fee-paid`} {...invalidProps(`${idPrefix}-fee-paid`, errors.feePaidAt)} max={today()} value={values.feePaidAt} onChange={set('feePaidAt')} className={inputClass} />
                </Field>
              )}
            </div>
          )}
          {assigns && values.employeeId && !unpaid && (
            <FeeSuggestion
              values={values}
              employee={employee}
              destination={destination}
              onUse={(fees) => onChange({ ...values, ...fees })}
            />
          )}
        </div>
      </div>
      {/* The days: a row of their own across both columns, two by two */}
      <div className="border-t border-neutral-200 pt-6 lg:col-span-2 admin-dark:border-neutral-700">
        <p className="mb-3 text-sm font-semibold">{t('commissions.fields.periods')}</p>
        <PeriodsEditor periods={values.periods} onChange={(periods) => onChange({ ...values, periods })} errors={errors} idPrefix={idPrefix} />
      </div>
    </div>
  );
}
