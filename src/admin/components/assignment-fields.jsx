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
import { ASSIGNMENT_TYPES, ASSIGNMENT_TYPE_ICONS, feeOf, feeSuggestion, formatKm, formatMoney, hoursOf, stepsOf, today } from '../commissions.js';
import { hasPoint, useRoute } from '../google-maps.js';
import Select from './select.jsx';
import DateInput from './date-input.jsx';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const disabledClass = 'disabled:cursor-not-allowed disabled:opacity-60';

const nf = (lang, digits = 2) => new Intl.NumberFormat(lang === 'en' ? 'en-BE' : 'nl-BE', { maximumFractionDigits: digits });

/** A choice between a few options in one small pill. */
function PillToggle({ label, value, onChange, options, disabled = false }) {
  return (
    <div className="flex w-fit rounded-full border border-neutral-200 p-0.5 admin-dark:border-neutral-700" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          disabled={disabled}
          onClick={() => onChange(option.value)}
          className={`cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
            value === option.value ? 'bg-neutral-900 text-white admin-dark:bg-white admin-dark:text-neutral-900' : 'text-neutral-600 admin-dark:text-neutral-300 hover:bg-neutral-100 admin-dark:hover:bg-white/10'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/**
 * The fee the job suggests, from the person's rates, as a sum: their hours,
 * the route from their address to the job and back, and the total. Filled in
 * with a click, each amount in its own field; never by itself.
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
  const suggest = (travelPerDay) => feeSuggestion({ periods: values.periods, travelPerDay, meters: route?.meters ?? null, hourlyRate: travel.hourlyRate, kmRate: travel.kmRate });
  const suggestion = suggest(values.travelPerDay);
  const noHourlyRate = (travel.hourlyRate ?? null) === null;
  const noKmRate = (travel.kmRate ?? null) === null;

  // Why a line has no amount
  const workNote = noHourlyRate ? 'noHourlyRate' : 'noHours';
  const travelNote = noKmRate ? 'noKmRate' : !fromHome ? 'noAddress' : !hasPoint(destination) ? 'noLocation' : 'noRoute';
  const lines = [
    {
      key: 'work',
      label: t('commissions.fields.fee'),
      sum: suggestion?.hasWork && t('commissions.feeSuggestion.work', { hours: nf(lang).format(suggestion.hours), rate: formatMoney(travel.hourlyRate, lang) }),
      amount: suggestion?.work,
      note: workNote,
    },
    {
      key: 'travel',
      label: t('commissions.fields.travelFee'),
      sum: suggestion?.hasTravel && t(suggestion.trips > 1 ? 'commissions.feeSuggestion.travelDays' : 'commissions.feeSuggestion.travel', { days: suggestion.trips, km: formatKm(suggestion.km, lang), rate: formatMoney(travel.kmRate, lang) }),
      amount: suggestion?.travel,
      note: travelNote,
      busy: routing && !noKmRate,
    },
  ];

  // Filled in: each amount in its own field (by the hour: the rate); one
  // that isn't known leaves its field alone
  const asValue = (amount) => (amount ? String(amount) : '');
  const fees = suggestion && {
    ...(suggestion.hasWork && (values.feeBy === 'hour' ? { feeRate: asValue(travel.hourlyRate) } : { fee: asValue(suggestion.work) })),
    ...(suggestion.hasTravel && { travelFee: asValue(suggestion.travel) }),
  };
  const same = Boolean(fees) && Object.entries(fees).every(([key, value]) => value === asValue(Number(values[key])));

  // Every day or one trip: an amount that was filled in from here follows
  const setPerDay = (travelPerDay) => {
    const filled = asValue(suggestion.travel) === asValue(Number(values.travelFee));
    onUse({ travelPerDay, ...(filled && { travelFee: asValue(suggest(travelPerDay).travel) }) });
  };

  if (noHourlyRate && noKmRate) {
    return (
      <div className="flex items-start gap-3 rounded-item bg-neutral-50 p-3 text-sm admin-dark:bg-white/5">
        <Calculator className="mt-0.5 size-4 shrink-0 text-gold-300" />
        <p className="text-neutral-500 admin-dark:text-neutral-400">{t('commissions.feeSuggestion.noRates', { name })}</p>
      </div>
    );
  }

  return (
    <div role="group" aria-label={t('commissions.feeSuggestion.title')} className="@container rounded-item bg-neutral-50 p-3 text-sm admin-dark:bg-white/5">
      <div className="flex flex-col gap-3 @md:flex-row @md:gap-4">
        <dl className="grid min-w-0 gap-x-4 gap-y-1.5 @md:grid-cols-[8.5rem_minmax(0,13.5rem)]">
          {lines.map(({ key, label, sum, amount, note, busy }) => (
            <div key={key} className="grid grid-cols-[1fr_auto] content-start gap-x-4 @md:grid-cols-1">
              <dt>{label}</dt>
              <dd className="tabular-nums @md:font-semibold">{busy ? <LoaderCircle className="inline size-3.5 animate-spin text-neutral-400" /> : sum ? formatMoney(amount, lang) : '–'}</dd>
              {sum && <dd className="text-xs text-neutral-500 admin-dark:text-neutral-400">{sum}</dd>}
              {key === 'travel' && sum && suggestion.days > 1 && (
                <dd className="col-span-full mt-1.5">
                  <PillToggle
                    label={t('commissions.feeSuggestion.trips')}
                    value={values.travelPerDay}
                    onChange={setPerDay}
                    options={[
                      { value: true, label: t('commissions.feeSuggestion.everyDay') },
                      { value: false, label: t('commissions.feeSuggestion.oneTrip') },
                    ]}
                  />
                </dd>
              )}
              {!sum && !busy && <dd className="text-xs text-amber-700 admin-dark:text-amber-300">{t(`commissions.feeSuggestion.${note}`, { name })}</dd>}
            </div>
          ))}
        </dl>
        {/* The total, with filling it in at the far right (below it when narrow) */}
        {suggestion && (
          <div className="flex shrink-0 flex-col gap-2 border-t border-neutral-200 pt-1.5 @md:grow @lg:flex-row @lg:justify-between @lg:gap-4 @md:border-t-0 @md:pt-0 admin-dark:border-neutral-700">
            <p className="flex justify-between gap-x-4 font-semibold @md:flex-col @md:justify-start">
              <span>{t('commissions.feeSuggestion.total')}</span>
              <span className="tabular-nums">{formatMoney(suggestion.fee, lang)}</span>
            </p>
            <button
              type="button"
              disabled={same || routing}
              onClick={() => onUse(fees)}
              className="cursor-pointer self-end rounded-full border border-neutral-300 px-3 py-1 text-xs font-semibold transition hover:bg-neutral-100 disabled:cursor-default disabled:opacity-50 @lg:self-center admin-dark:border-neutral-600 admin-dark:hover:bg-white/10"
            >
              {same ? t('commissions.feeSuggestion.used') : t('commissions.feeSuggestion.use')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const FEE_BY = ['fixed', 'hour'];

/** A fixed amount or by the hour; switching keeps what's there as a start. */
function FeeByToggle({ values, onChange, hourlyRate, disabled }) {
  const { t } = useTranslation(ADMIN_NS);
  const choose = (feeBy) => {
    if (feeBy === values.feeBy) return;
    if (feeBy === 'hour') onChange({ ...values, feeBy, feeRate: hasValue(values.feeRate) ? values.feeRate : String(hourlyRate ?? '') });
    else onChange({ ...values, feeBy, fee: String(feeOf(values)) });
  };
  // Looks like the fields around it: their height, border and corners
  return (
    <div className="flex h-10.5 w-full gap-1 rounded-lg border border-neutral-300 p-1 admin-dark:border-neutral-600" role="radiogroup" aria-label={t('commissions.fields.fee')}>
      {FEE_BY.map((feeBy) => (
        <button
          key={feeBy}
          type="button"
          role="radio"
          aria-checked={values.feeBy === feeBy}
          disabled={disabled}
          onClick={() => choose(feeBy)}
          className={`flex-1 cursor-pointer whitespace-nowrap rounded-md px-3 transition ${disabledClass} ${
            values.feeBy === feeBy
              ? 'bg-neutral-200/70 admin-dark:bg-white/15'
              : 'text-neutral-500 hover:text-neutral-900 admin-dark:text-neutral-400 admin-dark:hover:text-white'
          }`}
        >
          {t(`commissions.feeBy.${feeBy}`)}
        </button>
      ))}
    </div>
  );
}

/**
 * One assignment: what kind, status, price and delivery on the left; who
 * does it and their fee on the right (stacked on a small screen); its days
 * below, across both.
 */
const hasValue = (value) => value !== '' && value !== null && value !== undefined;

export default function AssignmentFields({ values, onChange, errors = {}, idPrefix = 'assignment', destination = null, saved = null }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const lang = i18n.language;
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
    onChange({ ...values, employeeId, ...(next?.unpaid && !values.feePaidAt ? { fee: '', feeBy: 'fixed', feeRate: '', travelFee: '' } : {}) });
  };

  const byHour = values.feeBy === 'hour';
  const fee = feeOf(values);

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:gap-x-8">
      {/* The kind and the answer share a row, so the fields below start level */}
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
      <div className="empty:hidden max-lg:order-1 lg:block! lg:self-end">
        <AnswerCard saved={saved} employeeId={values.employeeId} employees={employees ?? []} me={user?.id} />
      </div>
      <div className="flex flex-col gap-4">
        <Field id={`${idPrefix}-title`} label={t('commissions.fields.assignmentTitle')} error={errors.title}>
          <input id={`${idPrefix}-title`} {...invalidProps(`${idPrefix}-title`, errors.title)} value={values.title} onChange={set('title')} maxLength={255} placeholder={t('commissions.assignmentTitleHint')} className={inputClass} />
        </Field>
        <Field id={`${idPrefix}-status`} label={t('commissions.fields.step')}>
          <Select id={`${idPrefix}-status`} value={values.status} onChange={(value) => set('status')({ target: { value } })} options={[...stepsOf(values.type), 'cancelled'].map((status) => ({ value: status, label: t(`commissions.assignmentStatuses.${status}`) }))} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${idPrefix}-amount`} label={t('commissions.fields.amount')} error={errors.amount}>
            <input id={`${idPrefix}-amount`} {...invalidProps(`${idPrefix}-amount`, errors.amount)} type="number" min="0" step="0.01" value={values.amount} onChange={set('amount')} className={inputClass} />
          </Field>
          <Field id={`${idPrefix}-delivery`} label={t('commissions.fields.deliveryDue')} error={errors.deliveryDue}>
            <DateInput id={`${idPrefix}-delivery`} {...invalidProps(`${idPrefix}-delivery`, errors.deliveryDue)} value={values.deliveryDue} onChange={set('deliveryDue')} className={inputClass} />
          </Field>
        </div>
        <Field id={`${idPrefix}-description`} label={t('commissions.fields.description')}>
          <textarea id={`${idPrefix}-description`} rows={3} value={values.description} onChange={set('description')} maxLength={5000} className={`${inputClass} resize-y`} />
        </Field>
      </div>
      <div className="flex flex-col max-lg:order-1">
        {/* Who does it and what they get */}
        <div className="@container flex flex-col gap-4">
          <div className="flex flex-col gap-3 @sm:flex-row">
            <Field id={`${idPrefix}-employee`} label={t('commissions.fields.employee')} hint={assigns ? undefined : t('commissions.employeeOnlyManagers')} className="min-w-0 flex-1">
              <EmployeePicker id={`${idPrefix}-employee`} value={values.employeeId} onChange={pick} employees={employees ?? []} disabled={!assigns} />
            </Field>
            {/* How they're paid, level with the field itself (below its label) */}
            {!unpaid && (
              <div className="shrink-0 @sm:mt-6">
                <FeeByToggle values={values} onChange={onChange} hourlyRate={employee?.travel?.hourlyRate} disabled={!assigns} />
              </div>
            )}
          </div>
          {unpaid ? (
            <p className="rounded-xl bg-neutral-100 px-3 py-2 text-sm text-neutral-600 admin-dark:bg-white/5 admin-dark:text-neutral-300">
              {t('commissions.unpaidEmployee', { name: employee.name })}
            </p>
          ) : (
            // What the one doing it gets: set by administrators and managers
            <div className="grid gap-x-3 gap-y-4 @md:grid-cols-3">
              <Field
                id={`${idPrefix}-fee`}
                label={t(byHour ? 'commissions.fields.feeRate' : 'commissions.fields.fee')}
                hint={
                  !assigns
                    ? t('commissions.feeOnlyManagers')
                    : !byHour || !hasValue(values.feeRate)
                      ? undefined
                      : hasValue(fee)
                        ? t('commissions.feeByHourTotal', { hours: nf(lang).format(hoursOf(values.periods)), amount: formatMoney(fee, lang) })
                        : t('commissions.feeSuggestion.noHours')
                }
                error={errors.fee}
              >
                <input id={`${idPrefix}-fee`} {...invalidProps(`${idPrefix}-fee`, errors.fee)} type="number" min="0" step="0.01" value={byHour ? values.feeRate : values.fee} onChange={set(byHour ? 'feeRate' : 'fee')} disabled={!assigns} className={`${inputClass} ${disabledClass}`} />
              </Field>
              <Field id={`${idPrefix}-travel-fee`} label={t('commissions.fields.travelFee')} error={errors.travelFee}>
                <input id={`${idPrefix}-travel-fee`} {...invalidProps(`${idPrefix}-travel-fee`, errors.travelFee)} type="number" min="0" step="0.01" value={values.travelFee} onChange={set('travelFee')} disabled={!assigns} className={`${inputClass} ${disabledClass}`} />
              </Field>
              {assigns && (hasValue(fee) || hasValue(values.travelFee)) && (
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
      <div className="border-t border-neutral-200 pt-6 max-lg:order-1 lg:col-span-2 lg:mt-4 admin-dark:border-neutral-700">
        <p className="mb-3 text-sm font-semibold">{t('commissions.fields.periods')}</p>
        <PeriodsEditor periods={values.periods} onChange={(periods) => onChange({ ...values, periods })} errors={errors} idPrefix={idPrefix} />
      </div>
    </div>
  );
}
