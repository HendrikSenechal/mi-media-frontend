import { useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { Building2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import SupplierForm from '../components/supplier-form.jsx';
import Loader from '../components/loader.jsx';
import { useConfirm } from '../contexts/confirm.js';
import { ADMIN_NS } from '../i18n/index.js';
import { formatAddress, formatEnterpriseNumber } from '../clients.js';
import { dangerClass } from '../buttons.js';

const goldClass =
  'flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';
const iconButtonClass =
  'flex size-8 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 admin-dark:text-neutral-400 admin-dark:hover:bg-white/10';

/**
 * Werk > Kosten > Leveranciers: who costs come from. A supplier's default
 * category and percentages fill in a new cost from it.
 */
export default function SuppliersPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const { mutate } = useSWRConfig();
  const { data: suppliers, error, isLoading } = useSWR('suppliers', api.getAll);
  // The supplier being changed (its id), or 'new'
  const [editing, setEditing] = useState(null);
  const [removeError, setRemoveError] = useState(null);

  const remove = async (supplier) => {
    const message = supplier.costCount
      ? t('suppliers.deleteConfirmWithCosts', { name: supplier.name, count: supplier.costCount })
      : t('suppliers.deleteConfirm', { name: supplier.name });
    if (!(await confirm({ message, confirmLabel: t('common.delete') }))) return;
    setRemoveError(null);
    try {
      await api.deleteById('suppliers', { arg: supplier.id });
      await mutate((key) => typeof key === 'string' && (key.startsWith('suppliers') || key.startsWith('costs')), undefined, { revalidate: true });
    } catch (err) {
      setRemoveError(err);
    }
  };

  const numberOf = (supplier) =>
    supplier.type === 'be_company' && supplier.enterpriseNumber ? `BE ${formatEnterpriseNumber(supplier.enterpriseNumber)}` : supplier.enterpriseNumber;

  return (
    <div className="flex flex-col gap-4 p-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">{t('suppliers.title')}</h1>
          <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('suppliers.subtitle')}</p>
        </div>
        <button type="button" onClick={() => setEditing('new')} disabled={editing === 'new'} className={goldClass}>
          <Plus className="size-4" />
          {t('suppliers.add')}
        </button>
      </section>

      {editing === 'new' && <SupplierForm onDone={() => setEditing(null)} />}
      <ErrorMessage error={error || removeError} />

      {isLoading ? (
        <Loader />
      ) : !suppliers?.length ? (
        editing !== 'new' && (
          <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-neutral-300 admin-dark:border-neutral-600 p-8 text-center">
            <Building2 className="size-6 text-neutral-400" />
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('suppliers.empty')}</p>
          </div>
        )
      ) : (
        <section className="overflow-hidden rounded-card bg-white admin-dark:bg-neutral-800 shadow-sm">
          <ul className="divide-y divide-neutral-100 admin-dark:divide-white/5">
            {suppliers.map((supplier) =>
              editing === supplier.id ? (
                <li key={supplier.id} className="bg-neutral-50 p-2 admin-dark:bg-black/10">
                  <SupplierForm supplier={supplier} onDone={() => setEditing(null)} />
                </li>
              ) : (
                <li key={supplier.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-6 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{supplier.name}</p>
                    <p className="truncate text-xs text-neutral-500 admin-dark:text-neutral-400">
                      {[numberOf(supplier), formatAddress(supplier)].filter(Boolean).join(' · ') || t(`suppliers.types.${supplier.type}`)}
                    </p>
                  </div>
                  {supplier.defaultCategory && (
                    <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-600 admin-dark:bg-white/10 admin-dark:text-neutral-300">
                      {t(`costs.categories.${supplier.defaultCategory}`)}
                    </span>
                  )}
                  <span className="w-20 text-right text-sm tabular-nums text-neutral-500 admin-dark:text-neutral-400">
                    {t('suppliers.costCount', { count: supplier.costCount, formatted: supplier.costCount.toLocaleString(i18n.language) })}
                  </span>
                  <div className="flex">
                    <button type="button" onClick={() => setEditing(supplier.id)} aria-label={t('suppliers.edit')} title={t('suppliers.edit')} className={iconButtonClass}>
                      <Pencil className="size-4" />
                    </button>
                    <button type="button" onClick={() => remove(supplier)} aria-label={t('suppliers.delete')} title={t('suppliers.delete')} className={`${iconButtonClass} ${dangerClass}`}>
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
