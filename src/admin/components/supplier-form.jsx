import { useEffect, useRef, useState } from 'react';
import { useSWRConfig } from 'swr';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import CostCategoryFields from './cost-category-fields.jsx';
import ErrorMessage from './error-message.jsx';
import Field from './field.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { formatEnterpriseNumber, formatTelephone } from '../clients.js';
import { isPercentage } from '../costs.js';
import { invalidProps, isEmail, isEnterpriseNumber, isTelephone, useFieldErrors } from '../validation.js';

const SUPPLIER_TYPES = ['be_company', 'foreign_company', 'private'];
// Where a supplier can be; Belgian companies are in Belgium
const COUNTRIES = ['BE', 'NL', 'LU', 'FR', 'DE', 'IE', 'GB', 'US', 'ES', 'IT', 'SE', 'DK', 'PL', 'CN'];

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const selectClass =
  'w-full cursor-pointer rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-2 outline-none transition focus:border-gold-300';
const optionClass = 'bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white';
const secondaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60';
const goldClass =
  'flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';

const toValues = (supplier) => ({
  type: supplier?.type ?? 'be_company',
  enterpriseNumber: supplier?.type === 'be_company' ? formatEnterpriseNumber(supplier.enterpriseNumber) : (supplier?.enterpriseNumber ?? ''),
  name: supplier?.name ?? '',
  email: supplier?.email ?? '',
  telephone: supplier ? formatTelephone(supplier.telephone) : '',
  street: supplier?.street ?? '',
  houseNumber: supplier?.houseNumber ?? '',
  box: supplier?.box ?? '',
  postalCode: supplier?.postalCode ?? '',
  city: supplier?.city ?? '',
  country: supplier?.country ?? 'BE',
  category: supplier?.defaultCategory ?? '',
  professionalUse: String(supplier?.defaultProfessionalUse ?? 100),
  vatDeduction: String(supplier?.defaultVatDeduction ?? 100),
  remarks: supplier?.remarks ?? '',
});

function supplierErrors(values) {
  const errors = {};
  if (!values.name.trim()) errors.name = 'suppliers.errors.name';
  if (values.type === 'be_company' && values.enterpriseNumber.trim() && !isEnterpriseNumber(values.enterpriseNumber)) errors.enterpriseNumber = 'clients.errors.enterprise';
  if (values.email.trim() && !isEmail(values.email)) errors.email = 'clients.errors.email';
  if (values.telephone.trim() && !isTelephone(values.telephone.replace('(0)', ''))) errors.telephone = 'clients.errors.telephone';
  if (!isPercentage(values.professionalUse)) errors.professionalUse = 'costs.errors.percentage';
  if (!isPercentage(values.vatDeduction)) errors.vatDeduction = 'costs.errors.percentage';
  return errors;
}

/**
 * A new supplier, or one being changed, as a card; `onDone` gets the saved
 * supplier (or null when cancelled). `compact` fits it in a column: its
 * fields below each other, without a card of its own.
 */
export default function SupplierForm({ supplier, onDone, compact = false }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [values, setValues] = useState(() => toValues(supplier));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check, setServerError } = useFieldErrors(supplierErrors, values);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const company = values.type !== 'private';
  const belgian = values.type === 'be_company';
  const countryName = new Intl.DisplayNames([i18n.language], { type: 'region' });
  // Into view when it opens, ready to type
  const ref = useRef(null);
  useEffect(() => {
    ref.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    ref.current.querySelector('#supplier-name')?.focus({ preventScroll: true });
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setSaving(true);
    setError(null);
    const body = {
      type: values.type,
      enterpriseNumber: company ? values.enterpriseNumber : null,
      name: values.name,
      email: values.email,
      telephone: values.telephone,
      street: values.street,
      houseNumber: values.houseNumber,
      box: values.box,
      postalCode: values.postalCode,
      city: values.city,
      country: belgian ? 'BE' : values.country,
      defaultCategory: values.category || null,
      defaultProfessionalUse: Number(values.professionalUse),
      defaultVatDeduction: Number(values.vatDeduction),
      remarks: values.remarks,
    };
    try {
      const saved = supplier ? await api.patch('suppliers', { arg: { id: supplier.id, ...body } }) : await api.post('suppliers', { arg: body });
      // The list, and the costs that show its name
      await mutate((key) => typeof key === 'string' && (key.startsWith('suppliers') || key.startsWith('costs')), undefined, { revalidate: true });
      onDone(saved);
    } catch (err) {
      // The backend's check of the enterprise number, on its field
      if (err?.response?.status === 400 && /enterprise/i.test(err.response.data?.message)) setServerError('enterpriseNumber', 'clients.errors.enterprise');
      else setError(err);
      setSaving(false);
    }
  };

  return (
    <form ref={ref} onSubmit={submit} noValidate className={`flex scroll-mt-6 flex-col gap-5 ${compact ? 'rounded-item border border-neutral-200 p-4 admin-dark:border-neutral-700' : 'rounded-card bg-white p-6 shadow-sm admin-dark:bg-neutral-800'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={compact ? 'font-semibold' : 'text-lg font-bold'}>{supplier ? t('suppliers.edit') : t('suppliers.add')}</h2>
        <div className="flex gap-2">
          <button type="button" onClick={() => onDone(null)} className={secondaryClass}>
            {t('common.cancel')}
          </button>
          <button type="submit" disabled={saving} className={goldClass}>
            {saving ? t('settings.saving') : t('clients.save')}
          </button>
        </div>
      </div>
      {error && <ErrorMessage error={error} />}

      <div className={`grid gap-6 ${compact ? '' : 'lg:grid-cols-2'}`}>
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="supplier-type" label={t('suppliers.fields.type')}>
              <select id="supplier-type" value={values.type} onChange={set('type')} className={selectClass}>
                {SUPPLIER_TYPES.map((type) => (
                  <option key={type} value={type} className={optionClass}>
                    {t(`suppliers.types.${type}`)}
                  </option>
                ))}
              </select>
            </Field>
            {company && (
              <Field id="supplier-enterprise" label={belgian ? t('clients.fields.enterpriseNumber') : t('suppliers.fields.vatNumber')} error={errors.enterpriseNumber}>
                <div className="flex">
                  {belgian && (
                    <span className="flex items-center rounded-l-lg border border-r-0 border-neutral-300 bg-neutral-50 px-3 text-sm font-semibold text-neutral-500 admin-dark:border-neutral-600 admin-dark:bg-white/5 admin-dark:text-neutral-400">BE</span>
                  )}
                  <input
                    id="supplier-enterprise"
                    {...invalidProps('supplier-enterprise', errors.enterpriseNumber)}
                    value={values.enterpriseNumber}
                    onChange={set('enterpriseNumber')}
                    maxLength={30}
                    placeholder={belgian ? '0123.456.749' : 'NL123456789B01'}
                    className={`${inputClass} ${belgian ? 'rounded-l-none' : ''}`}
                  />
                </div>
              </Field>
            )}
          </div>
          <Field id="supplier-name" label={company ? t('suppliers.fields.companyName') : t('suppliers.fields.name')} error={errors.name}>
            <input id="supplier-name" {...invalidProps('supplier-name', errors.name)} value={values.name} onChange={set('name')} maxLength={255} className={inputClass} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="supplier-email" label={t('clients.fields.email')} error={errors.email}>
              <input id="supplier-email" {...invalidProps('supplier-email', errors.email)} type="email" value={values.email} onChange={set('email')} maxLength={255} className={inputClass} />
            </Field>
            <Field id="supplier-telephone" label={t('clients.fields.telephone')} error={errors.telephone}>
              <input id="supplier-telephone" {...invalidProps('supplier-telephone', errors.telephone)} type="tel" value={values.telephone} onChange={set('telephone')} maxLength={50} className={inputClass} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_6rem_6rem]">
            <Field id="supplier-street" label={t('clients.fields.street')}>
              <input id="supplier-street" value={values.street} onChange={set('street')} maxLength={255} className={inputClass} />
            </Field>
            <Field id="supplier-number" label={t('clients.fields.houseNumber')}>
              <input id="supplier-number" value={values.houseNumber} onChange={set('houseNumber')} maxLength={20} className={inputClass} />
            </Field>
            <Field id="supplier-box" label={t('suppliers.fields.box')}>
              <input id="supplier-box" value={values.box} onChange={set('box')} maxLength={20} className={inputClass} />
            </Field>
          </div>
          <div className={`grid gap-4 ${belgian ? 'sm:grid-cols-[8rem_minmax(0,1fr)]' : 'sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)]'}`}>
            <Field id="supplier-postal" label={t('clients.fields.postalCode')}>
              <input id="supplier-postal" value={values.postalCode} onChange={set('postalCode')} maxLength={20} className={inputClass} />
            </Field>
            <Field id="supplier-city" label={t('clients.fields.city')}>
              <input id="supplier-city" value={values.city} onChange={set('city')} maxLength={255} className={inputClass} />
            </Field>
            {!belgian && (
              <Field id="supplier-country" label={t('clients.fields.country')}>
                <select id="supplier-country" value={values.country} onChange={set('country')} className={selectClass}>
                  {[...new Set([...COUNTRIES, values.country])].map((code) => (
                    <option key={code} value={code} className={optionClass}>
                      {countryName.of(code)}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-item border border-neutral-200 p-4 admin-dark:border-neutral-700">
            <div>
              <h3 className="font-semibold">{t('suppliers.defaults')}</h3>
              <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('suppliers.defaultsHint')}</p>
            </div>
            <CostCategoryFields idPrefix="supplier" values={values} errors={errors} optional onChange={(patch) => setValues((v) => ({ ...v, ...patch }))} />
          </div>
          <Field id="supplier-remarks" label={t('suppliers.fields.remarks')} className="flex flex-1 flex-col">
            <textarea id="supplier-remarks" value={values.remarks} onChange={set('remarks')} rows={4} maxLength={5000} className={`${inputClass} flex-1 resize-y`} />
          </Field>
        </div>
      </div>
    </form>
  );
}
