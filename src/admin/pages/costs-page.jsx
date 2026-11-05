import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { CalendarDays, ChevronLeft, ChevronRight, Pencil, Plus, Receipt, Trash2, Undo2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import CostCategoryFields from '../components/cost-category-fields.jsx';
import ErrorMessage from '../components/error-message.jsx';
import Field from '../components/field.jsx';
import Figure from '../components/figure.jsx';
import Loader from '../components/loader.jsx';
import { useConfirm } from '../contexts/confirm.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { formatMoney } from '../commissions.js';
import { COST_CATEGORIES, VAT_RATES, costFigures, isPercentage } from '../costs.js';
import { invalidProps, isAmount, useFieldErrors } from '../validation.js';
import { dangerClass } from '../buttons.js';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const selectClass =
  'w-full cursor-pointer rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-2 outline-none transition focus:border-gold-300';
const optionClass = 'bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white';
const secondaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10 disabled:opacity-60';
const goldClass =
  'flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';
const iconButtonClass =
  'flex size-8 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 admin-dark:text-neutral-400 admin-dark:hover:bg-white/10';

// Today as "2026-11-03", in the browser's time
const today = () => new Date().toLocaleDateString('sv-SE');
// "85,50" as a number
const toNumber = (value) => Number(String(value).trim().replace(',', '.'));

const toValues = (cost) => ({
  date: cost?.date ?? today(),
  // Booked on the document's day, unless it has its own booking day
  sameDay: !cost?.bookingDate,
  bookingDate: cost?.bookingDate ?? '',
  dueDate: cost?.dueDate ?? '',
  reference: cost?.reference ?? '',
  supplierId: cost?.supplier ? String(cost.supplier.id) : '',
  description: cost?.description ?? '',
  validVatInvoice: cost?.validVatInvoice ?? true,
  category: cost?.category ?? 'small_purchases',
  professionalUse: String(cost?.professionalUse ?? COST_CATEGORIES.small_purchases.professionalUse),
  vatDeduction: String(cost?.vatDeduction ?? COST_CATEGORIES.small_purchases.vatDeduction),
  amount: cost ? String(cost.amount).replace('.', ',') : '',
  amountIncludesVat: cost?.amountIncludesVat ?? false,
  vatRate: String(cost?.vatRate ?? 21),
  commissionId: cost?.commission ? String(cost.commission.id) : '',
  remarks: cost?.remarks ?? '',
});

function costErrors(values) {
  const errors = {};
  if (!values.date) errors.date = 'costs.errors.date';
  if (!values.sameDay && !values.bookingDate) errors.bookingDate = 'costs.errors.date';
  if (values.dueDate && values.date && values.dueDate < values.date) errors.dueDate = 'costs.errors.dueDate';
  if (!values.supplierId && !values.description.trim()) errors.description = 'costs.errors.description';
  if (!isAmount(values.amount)) errors.amount = 'costs.errors.amount';
  if (!isPercentage(values.professionalUse)) errors.professionalUse = 'costs.errors.percentage';
  if (!isPercentage(values.vatDeduction)) errors.vatDeduction = 'costs.errors.percentage';
  return errors;
}

/** Two or three choices side by side, one of them on (Ja/Nee, excl./incl.). */
function Choice({ id, label, options, value, onChange }) {
  return (
    <div>
      <p id={id} className="mb-1 block text-sm font-semibold">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={id} className="flex rounded-lg border border-neutral-300 p-0.5 admin-dark:border-neutral-600">
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            onClick={() => onChange(option.value)}
            className={`flex-1 cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition ${
              value === option.value ? 'bg-gold-200 text-(color:--admin-on-accent)' : 'text-neutral-600 hover:bg-neutral-100 admin-dark:text-neutral-300 admin-dark:hover:bg-white/10'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** What the cost comes to, as it's being filled in. */
function Summary({ values }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const money = (amount) => formatMoney(amount, i18n.language);
  const figures = costFigures({
    amount: isAmount(values.amount) ? toNumber(values.amount) : 0,
    amountIncludesVat: values.amountIncludesVat,
    vatRate: Number(values.vatRate),
    professionalUse: isPercentage(values.professionalUse) ? Number(values.professionalUse) : 0,
    vatDeduction: isPercentage(values.vatDeduction) ? Number(values.vatDeduction) : 0,
    validVatInvoice: values.validVatInvoice,
  });
  const rows = [
    ['amountExclVat', figures.amountExclVat],
    ['vat', figures.vat],
    ['amountInclVat', figures.amountInclVat],
    ['deductibleVat', figures.deductibleVat],
  ];

  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 rounded-item bg-neutral-50 p-4 text-sm admin-dark:bg-white/5" aria-live="polite">
      {rows.map(([key, amount]) => (
        <div key={key} className="contents">
          <dt className="text-neutral-500 admin-dark:text-neutral-400">{t(`costs.summary.${key}`, { rate: values.vatRate })}</dt>
          <dd className="text-right tabular-nums">{money(amount)}</dd>
        </div>
      ))}
      <dt className="mt-1 border-t border-neutral-200 pt-2 font-semibold admin-dark:border-white/10">{t('costs.summary.businessCost')}</dt>
      <dd className="mt-1 border-t border-neutral-200 pt-2 text-right font-bold tabular-nums admin-dark:border-white/10">{money(figures.businessCost)}</dd>
    </dl>
  );
}

/** A new cost, or one being changed, as a card: saved, it joins the list. */
function CostForm({ cost, year, onDone }) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { mutate } = useSWRConfig();
  const { data: commissions } = useSWR('commissions', api.getAll);
  const { data: suppliers } = useSWR('suppliers', api.getAll);
  const [values, setValues] = useState(() => toValues(cost));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check } = useFieldErrors(costErrors, values);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const patch = (changes) => setValues((v) => ({ ...v, ...changes }));
  // Into view when it opens, ready to choose who it's from
  const ref = useRef(null);
  useEffect(() => {
    ref.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    ref.current.querySelector('#cost-supplier')?.focus({ preventScroll: true });
  }, []);

  // A supplier brings its usual category and percentages
  const chooseSupplier = (e) => {
    const supplier = suppliers?.find((s) => String(s.id) === e.target.value);
    if (!supplier) return patch({ supplierId: e.target.value });
    patch({
      supplierId: e.target.value,
      ...(supplier.defaultCategory && { category: supplier.defaultCategory }),
      professionalUse: String(supplier.defaultProfessionalUse),
      vatDeduction: String(supplier.defaultVatDeduction),
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setSaving(true);
    setError(null);
    const body = {
      date: values.date,
      bookingDate: values.sameDay ? null : values.bookingDate,
      dueDate: values.dueDate || null,
      reference: values.reference,
      description: values.description,
      validVatInvoice: values.validVatInvoice,
      category: values.category,
      professionalUse: Number(values.professionalUse),
      vatDeduction: Number(values.vatDeduction),
      amount: toNumber(values.amount),
      amountIncludesVat: values.amountIncludesVat,
      vatRate: Number(values.vatRate),
      supplierId: values.supplierId ? Number(values.supplierId) : null,
      commissionId: values.commissionId ? Number(values.commissionId) : null,
      remarks: values.remarks,
    };
    try {
      if (cost) await api.patch('costs', { arg: { id: cost.id, ...body } });
      else await api.post('costs', { arg: body });
      // The list (of whichever year), the suppliers' counts and the dashboard's figures
      await mutate((key) => typeof key === 'string' && (key.startsWith('costs') || key === 'suppliers' || key === 'commissions/dashboard'), undefined, { revalidate: true });
      onDone(Number(values.date.slice(0, 4)) !== year ? Number(values.date.slice(0, 4)) : null);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  return (
    <form ref={ref} onSubmit={submit} noValidate className="flex scroll-mt-6 flex-col gap-5 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{cost ? t('costs.edit') : t('costs.add')}</h2>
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

      <div className="grid gap-6 lg:grid-cols-2">
        {/* The document: who it's from, its days and number */}
        <div className="flex flex-col gap-4">
          <Field
            id="cost-supplier"
            label={t('costs.fields.supplier')}
            hint={
              <Link to={adminPath('/kosten/leveranciers')} className="text-gold-200 underline-offset-2 hover:underline">
                {t('costs.manageSuppliers')}
              </Link>
            }
          >
            <select id="cost-supplier" value={values.supplierId} onChange={chooseSupplier} className={selectClass}>
              <option value="" className={optionClass}>
                {t('costs.noSupplier')}
              </option>
              {suppliers?.map((supplier) => (
                <option key={supplier.id} value={supplier.id} className={optionClass}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="cost-date" label={t('costs.fields.date')} error={errors.date}>
              <input id="cost-date" {...invalidProps('cost-date', errors.date)} type="date" value={values.date} onChange={set('date')} className={inputClass} />
            </Field>
            <Field id="cost-due" label={t('costs.fields.dueDate')} error={errors.dueDate}>
              <input id="cost-due" {...invalidProps('cost-due', errors.dueDate)} type="date" value={values.dueDate} onChange={set('dueDate')} className={inputClass} />
            </Field>
          </div>
          <div className="flex flex-col gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={values.sameDay} onChange={set('sameDay')} className="size-4 cursor-pointer accent-gold-200" />
              {t('costs.fields.sameDay')}
            </label>
            {!values.sameDay && (
              <Field id="cost-booking" label={t('costs.fields.bookingDate')} error={errors.bookingDate} className="sm:w-1/2 sm:pr-2">
                <input id="cost-booking" {...invalidProps('cost-booking', errors.bookingDate)} type="date" value={values.bookingDate} onChange={set('bookingDate')} className={inputClass} />
              </Field>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="cost-reference" label={t('costs.fields.reference')}>
              <input id="cost-reference" value={values.reference} onChange={set('reference')} maxLength={100} placeholder={t('costs.referenceHint')} className={inputClass} />
            </Field>
            <Choice
              id="cost-valid"
              label={t('costs.fields.validVatInvoice')}
              value={values.validVatInvoice}
              onChange={(validVatInvoice) => patch({ validVatInvoice })}
              options={[
                { value: true, label: t('common.yes') },
                { value: false, label: t('common.no') },
              ]}
            />
          </div>
          <Field id="cost-description" label={t('costs.fields.description')} error={errors.description}>
            <input id="cost-description" {...invalidProps('cost-description', errors.description)} value={values.description} onChange={set('description')} maxLength={255} placeholder={t('costs.descriptionHint')} className={inputClass} />
          </Field>
          <Field id="cost-commission" label={t('costs.fields.commission')}>
            <select id="cost-commission" value={values.commissionId} onChange={set('commissionId')} className={selectClass}>
              <option value="" className={optionClass}>
                {t('costs.noCommission')}
              </option>
              {commissions?.map((commission) => (
                <option key={commission.id} value={commission.id} className={optionClass}>
                  {commission.title}
                  {commission.client?.name ? ` · ${commission.client.name}` : ''}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {/* What it costs, and what of it counts */}
        <div className="flex flex-col gap-4">
          <CostCategoryFields idPrefix="cost" values={values} errors={errors} onChange={patch} />
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem]">
            <Field id="cost-amount" label={t('costs.fields.amount')} error={errors.amount}>
              <input id="cost-amount" {...invalidProps('cost-amount', errors.amount)} inputMode="decimal" value={values.amount} onChange={set('amount')} placeholder="0,00" className={`${inputClass} tabular-nums`} />
            </Field>
            <Choice
              id="cost-includes"
              label={t('costs.fields.amountIs')}
              value={values.amountIncludesVat}
              onChange={(amountIncludesVat) => patch({ amountIncludesVat })}
              options={[
                { value: false, label: t('costs.exclVat') },
                { value: true, label: t('costs.inclVat') },
              ]}
            />
            <Field id="cost-rate" label={t('costs.fields.vatRate')}>
              <select id="cost-rate" value={values.vatRate} onChange={set('vatRate')} className={selectClass}>
                {VAT_RATES.map((rate) => (
                  <option key={rate} value={rate} className={optionClass}>
                    {rate}%
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Summary values={values} />
          <Field id="cost-remarks" label={t('costs.fields.remarks')}>
            <textarea id="cost-remarks" value={values.remarks} onChange={set('remarks')} rows={2} maxLength={5000} className={`${inputClass} resize-y`} />
          </Field>
        </div>
      </div>
    </form>
  );
}

/**
 * Werk > Kosten: what the work costs, a year at a time (by the document's
 * day). Each cost is a document from a supplier, with what of it counts for
 * the work; that counts as the dashboard's costs.
 */
export default function CostsPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const adminPath = useAdminPath();
  const { mutate } = useSWRConfig();
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const { data, error, isLoading } = useSWR(`costs?year=${year}`, api.getById, { keepPreviousData: true });
  // The cost being changed (its id), or 'new'
  const [editing, setEditing] = useState(null);
  const [removeError, setRemoveError] = useState(null);

  const costs = data?.items ?? [];
  const money = (amount) => formatMoney(amount, i18n.language);
  const sum = (list, key) => list.reduce((total, cost) => total + cost[key], 0);
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const longDate = (value) => new Date(`${value}T00:00`).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' });
  // A cost's name in the list: what it was, or who it's from
  const nameOf = (cost) => cost.description || cost.supplier?.name || t(`costs.categories.${cost.category}`);

  const remove = async (cost) => {
    if (!(await confirm({ message: t('costs.deleteConfirm', { description: nameOf(cost) }), confirmLabel: t('common.delete') }))) return;
    setRemoveError(null);
    try {
      await api.deleteById('costs', { arg: cost.id });
      await mutate((key) => typeof key === 'string' && (key.startsWith('costs') || key === 'suppliers' || key === 'commissions/dashboard'), undefined, { revalidate: true });
    } catch (err) {
      setRemoveError(err);
    }
  };
  // Saved on a day in another year: on to that year
  const done = (toYear) => {
    setEditing(null);
    if (toYear) setYear(toYear);
  };

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">{t('costs.title')}</h1>
          <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('costs.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setYear((y) => y - 1)} aria-label={t('costs.previousYear')} title={t('costs.previousYear')} className={iconButtonClass}>
            <ChevronLeft className="size-4" />
          </button>
          <h2 className="min-w-14 text-center font-semibold tabular-nums" aria-live="polite">
            {year}
          </h2>
          <button type="button" onClick={() => setYear((y) => y + 1)} aria-label={t('costs.nextYear')} title={t('costs.nextYear')} className={iconButtonClass}>
            <ChevronRight className="size-4" />
          </button>
          <button type="button" onClick={() => setEditing('new')} disabled={editing === 'new'} className={`ml-2 ${goldClass}`}>
            <Plus className="size-4" />
            {t('costs.add')}
          </button>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <Figure label={t('costs.figures.total', { year })} value={money(sum(costs, 'businessCost'))} hint={t('costs.figures.totalHint')} Icon={Receipt} />
        {year === thisYear ? (
          <Figure label={t('costs.figures.thisMonth')} value={money(sum(costs.filter((cost) => cost.date.slice(5, 7) === month), 'businessCost'))} Icon={CalendarDays} />
        ) : (
          <Figure label={t('costs.figures.perMonth')} value={money(sum(costs, 'businessCost') / 12)} Icon={CalendarDays} />
        )}
        <Figure label={t('costs.figures.deductibleVat')} value={money(sum(costs, 'deductibleVat'))} hint={t('costs.figures.deductibleVatHint')} Icon={Undo2} />
      </div>

      {editing === 'new' && <CostForm year={year} onDone={done} />}
      <ErrorMessage error={error || removeError} />

      {isLoading && !data ? (
        <Loader />
      ) : costs.length === 0 ? (
        editing !== 'new' && (
          <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-neutral-300 admin-dark:border-neutral-600 p-8 text-center">
            <Receipt className="size-6 text-neutral-400" />
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('costs.empty', { year })}</p>
          </div>
        )
      ) : (
        <section className="overflow-hidden rounded-card bg-white admin-dark:bg-neutral-800 shadow-sm">
          <ul className="divide-y divide-neutral-100 admin-dark:divide-white/5">
            {costs.map((cost) =>
              editing === cost.id ? (
                <li key={cost.id} className="bg-neutral-50 p-2 admin-dark:bg-black/10">
                  <CostForm cost={cost} year={year} onDone={done} />
                </li>
              ) : (
                <li key={cost.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-6 py-3">
                  <span className="w-28 shrink-0 text-sm tabular-nums text-neutral-500 admin-dark:text-neutral-400">{longDate(cost.date)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{nameOf(cost)}</p>
                    <p className="truncate text-xs text-neutral-500 admin-dark:text-neutral-400">
                      {/* Who it's from (when the name is its description), its number, its commission */}
                      {[
                        cost.description && cost.supplier && <span key="supplier">{cost.supplier.name}</span>,
                        cost.reference && <span key="reference">{cost.reference}</span>,
                        cost.commission && (
                          <Link key="commission" to={adminPath(`/commissies/${cost.commission.id}`)} className="text-gold-200 underline-offset-2 hover:underline">
                            {cost.commission.name}
                          </Link>
                        ),
                      ]
                        .filter(Boolean)
                        .flatMap((part, i) => (i ? [' · ', part] : [part]))}
                    </p>
                  </div>
                  <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-600 admin-dark:bg-white/10 admin-dark:text-neutral-300">
                    {t(`costs.categories.${cost.category}`)}
                  </span>
                  <div className="w-28 text-right">
                    <p className="font-semibold tabular-nums">{money(cost.amountInclVat)}</p>
                    <p className="text-xs tabular-nums text-neutral-500 admin-dark:text-neutral-400">{t('costs.exclAmount', { amount: money(cost.amountExclVat) })}</p>
                  </div>
                  <div className="flex">
                    <button type="button" onClick={() => setEditing(cost.id)} aria-label={t('costs.edit')} title={t('costs.edit')} className={iconButtonClass}>
                      <Pencil className="size-4" />
                    </button>
                    <button type="button" onClick={() => remove(cost)} aria-label={t('costs.delete')} title={t('costs.delete')} className={`${iconButtonClass} ${dangerClass}`}>
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              ),
            )}
          </ul>
        </section>
      )}
    </div>
  );
}
