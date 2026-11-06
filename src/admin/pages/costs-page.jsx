import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { Briefcase, Building2, CalendarDays, Check, ChevronLeft, ChevronRight, FileText, Lock, Paperclip, Pencil, Plus, Receipt, Trash2, Undo2, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import CostCategoryFields from '../components/cost-category-fields.jsx';
import ErrorMessage from '../components/error-message.jsx';
import Field from '../components/field.jsx';
import Figure from '../components/figure.jsx';
import Loader from '../components/loader.jsx';
import PickList from '../components/pick-list.jsx';
import SupplierForm from '../components/supplier-form.jsx';
import { useConfirm } from '../contexts/confirm.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { formatMoney, statusClass } from '../commissions.js';
import { formatEnterpriseNumber } from '../clients.js';
import { COST_CATEGORIES, VAT_RATES, costFigures, isPercentage } from '../costs.js';
import { invalidProps, isAmount, useFieldErrors } from '../validation.js';
import { dangerClass } from '../buttons.js';
import { costDay, quarterOf, useFiscalYear, useFiscalYears } from '../fiscal-year.js';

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
  supplier: cost?.supplier ?? null,
  description: cost?.description ?? '',
  validVatInvoice: cost?.validVatInvoice ?? true,
  category: cost?.category ?? 'small_purchases',
  professionalUse: String(cost?.professionalUse ?? COST_CATEGORIES.small_purchases.professionalUse),
  vatDeduction: String(cost?.vatDeduction ?? COST_CATEGORIES.small_purchases.vatDeduction),
  amount: cost ? String(cost.amount).replace('.', ',') : '',
  amountIncludesVat: cost?.amountIncludesVat ?? false,
  vatRate: String(cost?.vatRate ?? 21),
  commission: cost?.commission ?? null,
  remarks: cost?.remarks ?? '',
});

function costErrors(values) {
  const errors = {};
  if (!values.date) errors.date = 'costs.errors.date';
  if (!values.sameDay && !values.bookingDate) errors.bookingDate = 'costs.errors.date';
  if (values.dueDate && values.date && values.dueDate < values.date) errors.dueDate = 'costs.errors.dueDate';
  if (!values.supplier && !values.description.trim()) errors.description = 'costs.errors.description';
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

// "Nothing chosen" in a pick list
const NONE = { id: null };
const keyOf = (item) => item.id ?? 'none';
const muted = 'text-neutral-500 admin-dark:text-neutral-400';

// The form's steps (labels under "costs.stepper"), then done
const STEPS = ['supplier', 'document', 'cost'];
// The fields each step fills in, to know where an error is
const STEP_FIELDS = {
  2: ['date', 'bookingDate', 'dueDate', 'description', 'amount'],
  3: ['professionalUse', 'vatDeduction'],
};

/**
 * Where the form is: a numbered circle per step, the current one dark and
 * named, a tick at the end. Steps already reached can be clicked.
 */
function Stepper({ step, reached, onStep }) {
  const { t } = useTranslation(ADMIN_NS);
  const circle = 'flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold';
  const idle = 'bg-neutral-300 text-white admin-dark:bg-neutral-600 admin-dark:text-neutral-300';

  return (
    <ol className="flex items-center gap-3" aria-label={t('costs.stepper.label')}>
      {STEPS.map((key, i) => {
        const number = i + 1;
        const current = number === step;
        return (
          <li key={key} className="contents">
            <button
              type="button"
              onClick={() => onStep(number)}
              disabled={current || number > reached}
              aria-current={current ? 'step' : undefined}
              aria-label={t(`costs.stepper.${key}`)}
              title={t(`costs.stepper.${key}`)}
              className="flex shrink-0 cursor-pointer items-center gap-2 disabled:cursor-default"
            >
              <span className={`${circle} ${current ? 'bg-neutral-800 text-white admin-dark:bg-white admin-dark:text-neutral-900' : idle}`}>{number}</span>
              {current && <span className="hidden text-lg font-medium sm:inline">{t(`costs.stepper.${key}`)}</span>}
            </button>
            <span className="h-px min-w-4 flex-1 bg-neutral-200 admin-dark:bg-white/10" aria-hidden="true" />
          </li>
        );
      })}
      <li className={`${circle} ${idle}`} title={t('costs.stepper.done')}>
        <Check className="size-4" strokeWidth={3} />
      </li>
    </ol>
  );
}

/**
 * The receipt of a cost: a place to drop or choose one (an image or a PDF),
 * and once there, the receipt itself to read along.
 */
function ReceiptPanel({ receipt, onChange, onRemove }) {
  const { t } = useTranslation(ADMIN_NS);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('file', file);
      onChange(await api.post('costs/receipts', { arg: form }));
    } catch (err) {
      setError(err);
    } finally {
      setUploading(false);
    }
  };

  if (receipt) {
    const pdf = receipt.contentType === 'application/pdf';
    return (
      <div className="flex min-h-0 flex-col gap-2">
        <div className="flex items-center gap-2 text-sm">
          <FileText className="size-4 shrink-0 text-neutral-400" />
          <a href={receipt.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-medium underline-offset-2 hover:underline">
            {receipt.name}
          </a>
          <button type="button" onClick={onRemove} aria-label={t('costs.receipt.remove')} title={t('costs.receipt.remove')} className={`${iconButtonClass} ${dangerClass}`}>
            <Trash2 className="size-4" />
          </button>
        </div>
        {pdf ? (
          <iframe src={receipt.url} title={receipt.name} className="h-[36rem] w-full rounded-item border border-neutral-200 bg-white admin-dark:border-neutral-700" />
        ) : (
          <div className="flex h-[36rem] items-center justify-center overflow-auto rounded-item border border-neutral-200 bg-neutral-50 admin-dark:border-neutral-700 admin-dark:bg-black/20">
            <img src={receipt.url} alt={receipt.name} className="max-h-full max-w-full object-contain" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => inputRef.current.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files[0]);
        }}
        disabled={uploading}
        className={`flex h-72 cursor-pointer flex-col items-center justify-center gap-2 rounded-item border-2 border-dashed p-6 text-center transition disabled:cursor-wait ${
          dragging ? 'border-gold-200 bg-gold-200/5' : 'border-neutral-300 hover:border-gold-200 admin-dark:border-neutral-600'
        }`}
      >
        <Upload className="size-6 text-neutral-400" />
        <span className="font-medium">{uploading ? t('costs.receipt.uploading') : t('costs.receipt.drop')}</span>
        <span className={`text-xs ${muted}`}>{t('costs.receipt.types')}</span>
      </button>
      <input ref={inputRef} type="file" accept="image/*,application/pdf" hidden onChange={(e) => upload(e.target.files[0])} />
      {error && <ErrorMessage error={error} />}
    </div>
  );
}

/** Who the cost is from: found in the list, or made right here. */
function SupplierPicker({ supplier, onSupplier }) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const { data: suppliers, isLoading } = useSWR('suppliers', api.getAll);

  // By name, number or town; "none" on top while not searching
  const needle = search.trim().toLowerCase();
  const items = needle
    ? (suppliers ?? []).filter((s) => [s.name, s.enterpriseNumber, s.city].some((field) => field?.toLowerCase().includes(needle)))
    : [NONE, ...(suppliers ?? [])];

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{t('costs.fields.supplier')}</h3>
        <div role="tablist" className="flex rounded-lg border border-neutral-300 p-0.5 admin-dark:border-neutral-600">
          {[false, true].map((mode) => (
            <button
              key={String(mode)}
              type="button"
              role="tab"
              aria-selected={creating === mode}
              onClick={() => setCreating(mode)}
              className={`cursor-pointer rounded-md px-3 py-1 text-sm font-medium transition ${
                creating === mode ? 'bg-gold-200 text-(color:--admin-on-accent)' : 'text-neutral-600 hover:bg-neutral-100 admin-dark:text-neutral-300 admin-dark:hover:bg-white/10'
              }`}
            >
              {mode ? t('costs.newSupplier') : t('costs.findSupplier')}
            </button>
          ))}
        </div>
      </div>
      {creating ? (
        <SupplierForm
          compact
          onDone={(saved) => {
            if (saved) onSupplier(saved);
            setCreating(false);
          }}
        />
      ) : (
        <>
          <PickList
            id="cost-supplier"
            label={t('costs.fields.supplier')}
            search={search}
            onSearch={setSearch}
            placeholder={t('costs.searchSupplier')}
            items={items}
            itemKey={keyOf}
            selectedKey={supplier?.id ?? 'none'}
            onPick={(item) => onSupplier(item.id ? item : null)}
            loading={isLoading}
            empty={t('costs.noSupplierFound')}
            renderItem={(item) =>
              item.id ? (
                <span className="flex items-center gap-3">
                  <Building2 className="size-4 shrink-0 text-neutral-400" />
                  <span className="min-w-0">
                    <span className="block truncate">{item.name}</span>
                    <span className={`block truncate text-xs font-normal ${muted}`}>
                      {[item.type === 'be_company' && item.enterpriseNumber && `BE ${formatEnterpriseNumber(item.enterpriseNumber)}`, item.city, item.defaultCategory && t(`costs.categories.${item.defaultCategory}`)]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                </span>
              ) : (
                <span className={muted}>{t('costs.noSupplier')}</span>
              )
            }
          />
          <Link to={adminPath('/kosten/leveranciers')} className="self-start text-xs text-gold-200 underline-offset-2 hover:underline">
            {t('costs.manageSuppliers')}
          </Link>
        </>
      )}
    </section>
  );
}

/** The commission a cost is for: those nearest to the cost's day first. */
function CommissionPicker({ commission, date, onCommission }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 200);
    return () => clearTimeout(timer);
  }, [search]);

  const params = new URLSearchParams({ limit: '20', ...(date && { near: date }), ...(query && { search: query }) });
  const { data, isLoading } = useSWR(`commissions?${params}`, api.getAll, { keepPreviousData: true });
  const found = data ?? [];
  // The chosen one stays in the list, also when it isn't among the nearest
  const chosen = commission && !found.some((c) => c.id === commission.id) ? [{ id: commission.id, title: commission.name }] : [];
  const items = query ? found : [NONE, ...chosen, ...found];

  const shortDate = (value) => new Date(value).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-semibold">{t('costs.fields.commission')}</h3>
      <PickList
        id="cost-commission"
        label={t('costs.fields.commission')}
        search={search}
        onSearch={setSearch}
        placeholder={t('costs.findCommission')}
        items={items}
        itemKey={keyOf}
        selectedKey={commission?.id ?? 'none'}
        onPick={(item) => onCommission(item.id ? { id: item.id, name: item.title } : null)}
        loading={isLoading}
        heading={date && found.length > 0 ? t('costs.nearestCommissions', { date: shortDate(date) }) : null}
        empty={t('costs.noCommissionFound')}
        renderItem={(item) =>
          item.id ? (
            <span className="flex items-center gap-3">
              <Briefcase className="size-4 shrink-0 text-neutral-400" />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{item.title}</span>
                <span className={`block truncate text-xs font-normal ${muted}`}>{[item.client?.name, item.firstStart && shortDate(item.firstStart)].filter(Boolean).join(' · ')}</span>
              </span>
              {item.status && <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(item.status)}`}>{t(`commissions.statuses.${item.status}`)}</span>}
            </span>
          ) : (
            <span className={muted}>{t('costs.noCommission')}</span>
          )
        }
      />
    </section>
  );
}

/**
 * A new cost, or one being changed, as a card in three steps: who it's from
 * with its receipt, the document's details, then its commission and what
 * of it counts. Saved, it joins the list. A cost being changed opens on its
 * details, with every step open.
 */
function CostForm({ cost, year, onDone }) {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [step, setStep] = useState(cost ? 2 : 1);
  const [reached, setReached] = useState(cost ? 3 : 1);
  const [values, setValues] = useState(() => ({ ...toValues(cost), receipt: cost?.receipt ?? null }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check } = useFieldErrors(costErrors, values);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const patch = (changes) => setValues((v) => ({ ...v, ...changes }));
  const formId = `cost-form-${cost?.id ?? 'new'}`;
  // Into view when it opens
  const ref = useRef(null);
  useEffect(() => {
    ref.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);
  // Each step ready to type in
  useEffect(() => {
    ref.current.querySelector({ 1: '#cost-supplier', 2: '#cost-date', 3: '#cost-commission' }[step])?.focus({ preventScroll: true });
  }, [step]);

  const go = (to) => {
    setStep(to);
    setReached((r) => Math.max(r, to));
  };

  // A supplier brings its usual category and percentages
  const chooseSupplier = (supplier) =>
    patch(
      supplier
        ? {
          supplier: { id: supplier.id, name: supplier.name },
          ...(supplier.defaultCategory && { category: supplier.defaultCategory }),
          professionalUse: String(supplier.defaultProfessionalUse),
          vatDeduction: String(supplier.defaultVatDeduction),
        }
        : { supplier: null },
    );

  // A receipt uploaded here and not saved with the cost is deleted again
  const isNew = (receipt) => receipt && receipt.id !== cost?.receipt?.id;
  const discard = (receipt) => {
    if (isNew(receipt)) api.deleteById('costs/receipts', { arg: receipt.id }).catch(() => {});
  };
  const setReceipt = (receipt) => {
    discard(values.receipt);
    patch({ receipt });
  };
  const cancel = () => {
    discard(values.receipt);
    onDone(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    // The document's details first; an error elsewhere sends you to its step
    if (!check()) {
      const wrong = Object.keys(costErrors(values));
      const at = [2, 3].find((n) => STEP_FIELDS[n].some((field) => wrong.includes(field)));
      if (at && at !== step) setStep(at);
      return;
    }
    if (step === 2) return go(3);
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
      supplierId: values.supplier?.id ?? null,
      commissionId: values.commission?.id ?? null,
      remarks: values.remarks,
      receiptMediaId: values.receipt?.id ?? null,
    };
    try {
      if (cost) await api.patch('costs', { arg: { id: cost.id, ...body } });
      else await api.post('costs', { arg: body });
      // The list (of whichever year), the suppliers' counts and the dashboard's figures
      await mutate((key) => typeof key === 'string' && (key.startsWith('costs') || key === 'suppliers' || key === 'fiscal-years' || key.startsWith('commissions/dashboard')), undefined, { revalidate: true });
      // Counted in the year of its booking day (else its document's)
      const booked = Number(costDay(values).slice(0, 4));
      onDone(booked !== year ? booked : null);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  const receiptPanel = <ReceiptPanel receipt={values.receipt} onChange={setReceipt} onRemove={() => setReceipt(null)} />;

  return (
    <div ref={ref} className="flex scroll-mt-6 flex-col gap-5 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{cost ? t('costs.edit') : t('costs.add')}</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={cancel} className={secondaryClass}>
            {t('common.cancel')}
          </button>
          {step > 1 && (
            <button key="back" type="button" onClick={() => setStep(step - 1)} className={secondaryClass}>
              <ChevronLeft className="size-4" />
              {t('costs.back')}
            </button>
          )}
          {/* Each its own element: a button reused as another, the same click would act twice */}
          {step === 1 && (
            <button key="next1" type="button" onClick={() => go(2)} className={goldClass}>
              {t('costs.next')}
              <ChevronRight className="size-4" />
            </button>
          )}
          {step === 2 && (
            <button key="next2" type="submit" form={formId} className={goldClass}>
              {t('costs.next')}
              <ChevronRight className="size-4" />
            </button>
          )}
          {step === 3 && (
            <button key="save" type="submit" form={formId} disabled={saving} className={goldClass}>
              {saving ? t('settings.saving') : t('clients.save')}
            </button>
          )}
        </div>
      </div>
      <Stepper step={step} reached={reached} onStep={setStep} />
      {error && <ErrorMessage error={error} />}

      {step === 1 ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <SupplierPicker supplier={values.supplier} onSupplier={chooseSupplier} />
          <section className="flex flex-col gap-3">
            {/* As high as the supplier's heading with its switch */}
            <h3 className="flex min-h-8.5 items-center font-semibold">{t('costs.receipt.title')}</h3>
            {receiptPanel}
          </section>
        </div>
      ) : (
        <form id={formId} onSubmit={submit} noValidate>
          {step === 2 ? (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* The document's details, read off the receipt beside them */}
              <div className="flex flex-col gap-4">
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
              </div>
              {receiptPanel}
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <CommissionPicker commission={values.commission} date={values.date} onCommission={(commission) => patch({ commission })} />
              {/* What of it counts for the work */}
              <div className="flex flex-col gap-4">
                <CostCategoryFields idPrefix="cost" values={values} errors={errors} onChange={patch} />
                <Summary values={values} />
                <Field id="cost-remarks" label={t('costs.fields.remarks')}>
                  <textarea id="cost-remarks" value={values.remarks} onChange={set('remarks')} rows={2} maxLength={5000} className={`${inputClass} resize-y`} />
                </Field>
              </div>
            </div>
          )}
        </form>
      )}
    </div>
  );
}

/**
 * Werk > Kosten: what the work costs in the fiscal year picked in the top bar
 * (by booking day, else the document's), quarter by quarter; a closed
 * quarter's costs can't change. Each cost is a document from a supplier, with what of it counts for
 * the work; that counts as the dashboard's costs.
 */
export default function CostsPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const adminPath = useAdminPath();
  const { mutate } = useSWRConfig();
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useFiscalYear();
  const { data, error, isLoading } = useSWR(`costs?year=${year}`, api.getById, { keepPreviousData: true });
  const { data: fiscalYears } = useFiscalYears();
  const quarterClosed = (quarter) => fiscalYears?.find((y) => y.year === year)?.quarters.find((q) => q.quarter === quarter)?.closed;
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
      await mutate((key) => typeof key === 'string' && (key.startsWith('costs') || key === 'suppliers' || key === 'fiscal-years' || key.startsWith('commissions/dashboard')), undefined, { revalidate: true });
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
          <h1 className="text-2xl font-bold">
            {t('costs.title')} <span className="text-neutral-400">{year}</span>
          </h1>
          <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('costs.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setYear(year - 1)} aria-label={t('costs.previousYear')} title={t('costs.previousYear')} className={iconButtonClass}>
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" onClick={() => setYear(year + 1)} aria-label={t('costs.nextYear')} title={t('costs.nextYear')} className={iconButtonClass}>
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
          <Figure label={t('costs.figures.thisMonth')} value={money(sum(costs.filter((cost) => costDay(cost).slice(5, 7) === month), 'businessCost'))} Icon={CalendarDays} />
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
            {costs.flatMap((cost, index) => [
              // A heading above each quarter, newest first like the costs
              (index === 0 || quarterOf(costDay(costs[index - 1])) !== quarterOf(costDay(cost))) && (
                <li key={`q${quarterOf(costDay(cost))}`} className="flex items-center justify-between gap-3 bg-neutral-50 px-6 py-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 admin-dark:bg-black/10 admin-dark:text-neutral-400">
                  <span>
                    Q{quarterOf(costDay(cost))} {year}
                  </span>
                  {quarterClosed(quarterOf(costDay(cost))) && (
                    <span className="flex items-center gap-1 normal-case tracking-normal">
                      <Lock className="size-3" />
                      {t('fiscal.quarterClosed')}
                    </span>
                  )}
                </li>
              ),
              editing === cost.id ? (
                <li key={cost.id} className="bg-neutral-50 p-2 admin-dark:bg-black/10">
                  <CostForm cost={cost} year={year} onDone={done} />
                </li>
              ) : (
                <li key={cost.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-6 py-3">
                  <span className="w-28 shrink-0 text-sm tabular-nums text-neutral-500 admin-dark:text-neutral-400" title={cost.bookingDate ? t('costs.bookedOn', { date: longDate(cost.bookingDate) }) : undefined}>
                    {longDate(cost.date)}
                    {cost.bookingDate && cost.bookingDate !== cost.date && <span className="block text-xs">{t('costs.bookedOn', { date: longDate(cost.bookingDate) })}</span>}
                  </span>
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
                    {cost.receipt && (
                      <a href={cost.receipt.url} target="_blank" rel="noreferrer" aria-label={t('costs.receipt.open')} title={t('costs.receipt.open')} className={iconButtonClass}>
                        <Paperclip className="size-4" />
                      </a>
                    )}
                    {cost.locked ? (
                      // In a closed quarter: stays as it is
                      <span title={t('fiscal.lockedHint')} aria-label={t('fiscal.lockedHint')} className="flex size-8 items-center justify-center text-neutral-400">
                        <Lock className="size-4" />
                      </span>
                    ) : (
                      <>
                        <button type="button" onClick={() => setEditing(cost.id)} aria-label={t('costs.edit')} title={t('costs.edit')} className={iconButtonClass}>
                          <Pencil className="size-4" />
                        </button>
                        <button type="button" onClick={() => remove(cost)} aria-label={t('costs.delete')} title={t('costs.delete')} className={`${iconButtonClass} ${dangerClass}`}>
                          <Trash2 className="size-4" />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              ),
            ])}
          </ul>
        </section>
      )}
    </div>
  );
}
