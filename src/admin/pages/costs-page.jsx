import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { CalendarDays, ChevronLeft, ChevronRight, Hash, Pencil, Plus, Receipt, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Field from '../components/field.jsx';
import Figure from '../components/figure.jsx';
import Loader from '../components/loader.jsx';
import { useConfirm } from '../contexts/confirm.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { formatMoney } from '../commissions.js';
import { invalidProps, isAmount, useFieldErrors } from '../validation.js';
import { dangerClass } from '../buttons.js';

// The kinds of costs, as the backend knows them (labels under "costs.categories")
const CATEGORIES = ['equipment', 'travel', 'software', 'subcontracting', 'other'];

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

const toValues = (cost) => ({
  date: cost?.date ?? today(),
  description: cost?.description ?? '',
  category: cost?.category ?? 'equipment',
  amount: cost ? String(cost.amount) : '',
  commissionId: cost?.commission ? String(cost.commission.id) : '',
});

function costErrors(values) {
  const errors = {};
  if (!values.date) errors.date = 'costs.errors.date';
  if (!values.description.trim()) errors.description = 'costs.errors.description';
  if (!isAmount(values.amount)) errors.amount = 'costs.errors.amount';
  return errors;
}

/** A new cost, or one being changed, as a card: saved, it joins the list. */
function CostForm({ cost, year, onDone }) {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const { data: commissions } = useSWR('commissions', api.getAll);
  const [values, setValues] = useState(() => toValues(cost));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check } = useFieldErrors(costErrors, values);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  // Into view when it opens, ready to type
  const ref = useRef(null);
  useEffect(() => {
    ref.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    ref.current.querySelector('#cost-description')?.focus({ preventScroll: true });
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setSaving(true);
    setError(null);
    const body = {
      date: values.date,
      description: values.description.trim(),
      category: values.category,
      amount: Number(values.amount.replace(',', '.')),
      commissionId: values.commissionId ? Number(values.commissionId) : null,
    };
    try {
      if (cost) await api.patch('costs', { arg: { id: cost.id, ...body } });
      else await api.post('costs', { arg: body });
      // The list (of whichever year) and the dashboard's figures
      await mutate((key) => typeof key === 'string' && (key.startsWith('costs') || key === 'commissions/dashboard'), undefined, { revalidate: true });
      onDone(Number(values.date.slice(0, 4)) !== year ? Number(values.date.slice(0, 4)) : null);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  return (
    <form ref={ref} onSubmit={submit} noValidate className="flex scroll-mt-6 flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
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
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[10rem_minmax(0,2fr)_minmax(0,1fr)_8rem_minmax(0,1.5fr)]">
        <Field id="cost-date" label={t('costs.fields.date')} error={errors.date}>
          <input id="cost-date" {...invalidProps('cost-date', errors.date)} type="date" value={values.date} onChange={set('date')} className={inputClass} />
        </Field>
        <Field id="cost-description" label={t('costs.fields.description')} error={errors.description}>
          <input id="cost-description" {...invalidProps('cost-description', errors.description)} value={values.description} onChange={set('description')} maxLength={255} placeholder={t('costs.descriptionHint')} className={inputClass} />
        </Field>
        <Field id="cost-category" label={t('costs.fields.category')}>
          <select id="cost-category" value={values.category} onChange={set('category')} className={selectClass}>
            {CATEGORIES.map((category) => <option key={category} value={category} className={optionClass}>{t(`costs.categories.${category}`)}</option>)}
          </select>
        </Field>
        <Field id="cost-amount" label={t('costs.fields.amount')} error={errors.amount}>
          <input id="cost-amount" {...invalidProps('cost-amount', errors.amount)} inputMode="decimal" value={values.amount} onChange={set('amount')} placeholder="0,00" className={inputClass} />
        </Field>
        <Field id="cost-commission" label={t('costs.fields.commission')}>
          <select id="cost-commission" value={values.commissionId} onChange={set('commissionId')} className={selectClass}>
            <option value="" className={optionClass}>{t('costs.noCommission')}</option>
            {commissions?.map((commission) => (
              <option key={commission.id} value={commission.id} className={optionClass}>
                {commission.title}{commission.client?.name ? ` · ${commission.client.name}` : ''}
              </option>
            ))}
          </select>
        </Field>
      </div>
    </form>
  );
}

/**
 * Werk > Kosten: what the work costs, a year at a time. Each cost has its
 * day, a kind and maybe the commission it was for; they count as the
 * dashboard's costs.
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
  const total = costs.reduce((sum, cost) => sum + cost.amount, 0);
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const monthTotal = costs.filter((cost) => cost.date.slice(5, 7) === month).reduce((sum, cost) => sum + cost.amount, 0);
  const longDate = (value) => new Date(`${value}T00:00`).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' });

  const remove = async (cost) => {
    if (!(await confirm({ message: t('costs.deleteConfirm', { description: cost.description }), confirmLabel: t('common.delete') }))) return;
    setRemoveError(null);
    try {
      await api.deleteById('costs', { arg: cost.id });
      await mutate((key) => typeof key === 'string' && (key.startsWith('costs') || key === 'commissions/dashboard'), undefined, { revalidate: true });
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
          <h2 className="min-w-14 text-center font-semibold tabular-nums" aria-live="polite">{year}</h2>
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
        <Figure label={t('costs.figures.total', { year })} value={money(total)} Icon={Receipt} />
        {year === thisYear ? (
          <Figure label={t('costs.figures.thisMonth')} value={money(monthTotal)} Icon={CalendarDays} />
        ) : (
          <Figure label={t('costs.figures.perMonth')} value={money(total / 12)} Icon={CalendarDays} />
        )}
        <Figure label={t('costs.figures.count')} value={costs.length.toLocaleString(i18n.language)} Icon={Hash} />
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
                    <p className="truncate font-medium">{cost.description}</p>
                    {cost.commission && (
                      <Link to={adminPath(`/commissies/${cost.commission.id}`)} className="block truncate text-xs text-gold-200 underline-offset-2 hover:underline">
                        {cost.commission.title}
                      </Link>
                    )}
                  </div>
                  <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-600 admin-dark:bg-white/10 admin-dark:text-neutral-300">
                    {t(`costs.categories.${cost.category}`)}
                  </span>
                  <span className="w-24 text-right font-semibold tabular-nums">{money(cost.amount)}</span>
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
