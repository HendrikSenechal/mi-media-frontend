import { useTranslation } from 'react-i18next';
import { ADMIN_NS } from '../i18n/index.js';
import { COST_CATEGORIES } from '../costs.js';
import { invalidProps } from '../validation.js';
import Field from './field.jsx';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const selectClass =
  'w-full cursor-pointer rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-2 outline-none transition focus:border-gold-300';
const optionClass = 'bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white';

/** A percentage's input, with % behind it. */
function PercentField({ id, label, value, error, onChange }) {
  return (
    <Field id={id} label={label} error={error}>
      <div className="relative">
        <input id={id} {...invalidProps(id, error)} inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value)} className={`${inputClass} pr-8 tabular-nums`} />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-neutral-500 admin-dark:text-neutral-400">%</span>
      </div>
    </Field>
  );
}

/**
 * A cost's kind with its percentages: what's for the work and how much of the
 * VAT may be deducted. Choosing a kind fills in its usual percentages.
 * `optional` allows no kind (a supplier without a default).
 */
export default function CostCategoryFields({ idPrefix, values, errors = {}, onChange, optional = false }) {
  const { t } = useTranslation(ADMIN_NS);
  const choose = (category) => onChange(category ? { category, ...stringsOf(COST_CATEGORIES[category]) } : { category });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id={`${idPrefix}-category`} label={t('costs.fields.category')} hint={values.category && t(`costs.categoryHints.${values.category}`)} className="sm:col-span-2">
        <select id={`${idPrefix}-category`} value={values.category} onChange={(e) => choose(e.target.value)} className={selectClass}>
          {optional && <option value="" className={optionClass}>{t('suppliers.noCategory')}</option>}
          {Object.keys(COST_CATEGORIES).map((category) => (
            <option key={category} value={category} className={optionClass}>
              {t(`costs.categories.${category}`)}
            </option>
          ))}
        </select>
      </Field>
      <PercentField
        id={`${idPrefix}-professional`}
        label={t('costs.fields.professionalUse')}
        value={values.professionalUse}
        error={errors.professionalUse}
        onChange={(professionalUse) => onChange({ professionalUse })}
      />
      <PercentField
        id={`${idPrefix}-deduction`}
        label={t('costs.fields.vatDeduction')}
        value={values.vatDeduction}
        error={errors.vatDeduction}
        onChange={(vatDeduction) => onChange({ vatDeduction })}
      />
    </div>
  );
}

// The percentages as the inputs hold them
const stringsOf = ({ professionalUse, vatDeduction }) => ({ professionalUse: String(professionalUse), vatDeduction: String(vatDeduction) });
