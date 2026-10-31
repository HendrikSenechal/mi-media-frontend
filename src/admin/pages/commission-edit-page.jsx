import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { ArrowLeft, FileText, Repeat } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import AssignmentFields from '../components/assignment-fields.jsx';
import ClientSelect from '../components/client-select.jsx';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { CATEGORIES, COMMISSION_STATUSES, assignmentError, assignmentToInput, assignmentToValues, categoryFromPage, periodsFromRequest, newPeriod } from '../commissions.js';
import { requestName } from '../requests.js';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300';
const selectClass =
  'w-full cursor-pointer rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-2 outline-none transition focus:border-gold-300';
const optionClass = 'bg-white text-neutral-900 admin-dark:bg-neutral-800 admin-dark:text-white';

// Every cached list or view that a commission shows up in
const isAffectedKey = (key) => typeof key === 'string' && ['commissions', 'requests', 'clients'].some((prefix) => key.startsWith(prefix));

function Field({ id, label, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-neutral-500 admin-dark:text-neutral-400">{hint}</p>}
    </div>
  );
}

const toValues = (commission) => ({
  client: commission.client,
  type: commission.type,
  title: commission.title,
  description: commission.description ?? '',
  category: commission.category,
  status: commission.status,
  quoteAmount: commission.quoteAmount ?? '',
  rateAmount: commission.rateAmount ?? '',
  startsOn: commission.startsOn ?? '',
  endsOn: commission.endsOn ?? '',
  invoicedAt: commission.invoicedAt ?? '',
  isActive: commission.isActive,
});

// A new commission's starting values, from a request or a client
function startValues(request, client) {
  return {
    client: request?.client ?? client ?? null,
    type: 'project',
    title: request ? (request.companyName ? `${request.companyName}` : requestName(request)) : '',
    description: request?.message ?? '',
    category: request ? categoryFromPage(request.page) : 'other',
    status: 'draft',
    quoteAmount: '',
    rateAmount: '',
    startsOn: '',
    endsOn: '',
    invoicedAt: '',
    isActive: true,
  };
}

function CommissionForm({ commission, request, client }) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const navigate = useNavigate();
  const { mutate } = useSWRConfig();
  const creating = !commission;
  const [values, setValues] = useState(commission ? toValues(commission) : startValues(request, client));
  const [first, setFirst] = useState(() => ({
    ...assignmentToValues(null),
    title: request ? t(`requests.types.${request.type}`) : '',
    periods: request ? periodsFromRequest(request) : [newPeriod()],
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const contract = values.type === 'contract';

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const number = (value) => (value === '' || value === null ? null : Number(value));

  const submit = async (e) => {
    e.preventDefault();
    const problem = !values.client
      ? 'commissions.errors.client'
      : !values.title.trim()
        ? 'commissions.errors.title'
        : creating
          ? assignmentError(first)
          : null;
    if (problem) {
      setError(t(problem));
      return;
    }
    setSaving(true);
    setError(null);
    const body = {
      clientId: values.client.id,
      type: values.type,
      title: values.title.trim(),
      description: values.description.trim() || null,
      category: values.category,
      status: values.status,
      quoteAmount: contract ? null : number(values.quoteAmount),
      rateAmount: contract ? number(values.rateAmount) : null,
      startsOn: contract ? values.startsOn || null : null,
      endsOn: contract ? values.endsOn || null : null,
      invoicedAt: contract ? null : values.invoicedAt || null,
      isActive: values.isActive,
    };
    try {
      const saved = creating
        ? await api.post('commissions', { arg: { ...body, ...(request && { requestId: request.id }), assignments: [assignmentToInput(first)] } })
        : await api.patch('commissions', { arg: { id: commission.id, ...body } });
      await mutate(isAffectedKey, undefined, { revalidate: true });
      navigate(adminPath(`/commissies/${saved.id}`), { replace: true });
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  const backTo = adminPath(request ? `/aanvragen/${request.id}` : commission ? `/commissies/${commission.id}` : '/commissies');

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <Link to={backTo} aria-label={t('clients.back')} className="rounded-full p-1.5 text-neutral-500 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
            <ArrowLeft className="size-4" />
          </Link>
          <h1 className="text-2xl font-bold">{creating ? t('commissions.newTitle') : t('clients.editTitle', { name: commission.title })}</h1>
        </div>
        <div className="flex gap-3">
          <Link to={backTo} className="rounded-full border border-neutral-300 admin-dark:border-neutral-600 px-5 py-2 font-semibold transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
            {t('clients.cancel')}
          </Link>
          <button type="submit" disabled={saving} className="cursor-pointer rounded-full bg-linear-to-r from-gold-100 to-gold-400 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-500 hover:to-gold-200 disabled:cursor-wait disabled:opacity-70">
            {saving ? t('settings.saving') : t('clients.save')}
          </button>
        </div>
      </div>

      {request && (
        <p className="rounded-xl border border-gold-200/60 bg-gold-300/10 px-4 py-3 text-sm">
          {t('commissions.fromRequest', { name: requestName(request) })}
        </p>
      )}
      {error && <ErrorMessage error={error} />}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex flex-col gap-4 self-start rounded-2xl bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
          <h2 className="text-lg font-bold">{t('commissions.commission')}</h2>
          <Field id="commission-client" label={t('commissions.fields.client')}>
            <ClientSelect value={values.client} onChange={(c) => setValues((v) => ({ ...v, client: c }))} disabled={Boolean(request?.client)} />
          </Field>

          <div className="flex rounded-full border border-neutral-200 admin-dark:border-neutral-700 p-0.5 self-start" role="radiogroup" aria-label={t('commissions.fields.type')}>
            {[['project', FileText], ['contract', Repeat]].map(([type, Icon]) => (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={values.type === type}
                onClick={() => setValues((v) => ({ ...v, type }))}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  values.type === type ? 'bg-neutral-900 text-white admin-dark:bg-white admin-dark:text-neutral-900' : 'text-neutral-600 admin-dark:text-neutral-300 hover:bg-neutral-100 admin-dark:hover:bg-white/10'
                }`}
              >
                <Icon className="size-4" />
                {t(`commissions.types.${type}`)}
              </button>
            ))}
          </div>
          <p className="-mt-2 text-xs text-neutral-500 admin-dark:text-neutral-400">{t(`commissions.typeHints.${values.type}`)}</p>

          <Field id="commission-title" label={t('commissions.fields.title')}>
            <input id="commission-title" value={values.title} onChange={set('title')} maxLength={255} className={inputClass} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="commission-category" label={t('commissions.fields.category')}>
              <select id="commission-category" value={values.category} onChange={set('category')} className={selectClass}>
                {CATEGORIES.map((category) => <option key={category} value={category} className={optionClass}>{t(`commissions.categories.${category}`)}</option>)}
              </select>
            </Field>
            <Field id="commission-status" label={t('commissions.fields.status')}>
              <select id="commission-status" value={values.status} onChange={set('status')} className={selectClass}>
                {COMMISSION_STATUSES.map((status) => <option key={status} value={status} className={optionClass}>{t(`commissions.statuses.${status}`)}</option>)}
              </select>
            </Field>
          </div>
          <Field id="commission-description" label={t('commissions.fields.description')}>
            <textarea id="commission-description" rows={4} value={values.description} onChange={set('description')} maxLength={5000} className={`${inputClass} resize-y`} />
          </Field>

          {contract ? (
            <>
              <Field id="commission-rate" label={t('commissions.fields.rateAmount')} hint={t('commissions.rateHint')}>
                <input id="commission-rate" type="number" min="0" step="0.01" value={values.rateAmount} onChange={set('rateAmount')} className={inputClass} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="commission-starts" label={t('commissions.fields.startsOn')}>
                  <input id="commission-starts" type="date" value={values.startsOn} onChange={set('startsOn')} className={inputClass} />
                </Field>
                <Field id="commission-ends" label={t('commissions.fields.endsOn')}>
                  <input id="commission-ends" type="date" value={values.endsOn} onChange={set('endsOn')} className={inputClass} />
                </Field>
              </div>
            </>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="commission-quote" label={t('commissions.fields.quoteAmount')}>
                <input id="commission-quote" type="number" min="0" step="0.01" value={values.quoteAmount} onChange={set('quoteAmount')} className={inputClass} />
              </Field>
              <Field id="commission-invoiced" label={t('commissions.fields.invoicedAt')}>
                <input id="commission-invoiced" type="date" value={values.invoicedAt} onChange={set('invoicedAt')} className={inputClass} />
              </Field>
            </div>
          )}
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={values.isActive} onChange={set('isActive')} className="size-4 accent-gold-300" />
            {t('commissions.fields.isActive')}
          </label>
        </section>

        {creating && (
          <section className="flex flex-col gap-4 self-start rounded-2xl bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
            <div>
              <h2 className="text-lg font-bold">{t('commissions.firstAssignment')}</h2>
              <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('commissions.firstAssignmentHint')}</p>
            </div>
            <AssignmentFields values={first} onChange={setFirst} contract={contract} rateAmount={values.rateAmount} />
          </section>
        )}
      </div>
    </form>
  );
}

/** /commissies/nieuw (?aanvraag=12 or ?klant=3) or /commissies/:id/bewerken. */
export default function CommissionEditPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const adminPath = useAdminPath();
  const requestId = !id && /^\d+$/.test(searchParams.get('aanvraag') ?? '') ? searchParams.get('aanvraag') : null;
  const clientId = !id && /^\d+$/.test(searchParams.get('klant') ?? '') ? searchParams.get('klant') : null;
  const { data: commission, error } = useSWR(id ? `commissions/${id}` : null, api.getById);
  const { data: request, error: requestError } = useSWR(requestId ? `requests/${requestId}` : null, api.getById);
  const { data: client, error: clientError } = useSWR(clientId ? `clients/${clientId}` : null, api.getById);

  const failed = error || requestError || clientError;
  if (error?.response?.status === 404) return <Navigate replace to={adminPath('/commissies')} />;
  if (failed) return <div className="p-6"><ErrorMessage error={failed} /></div>;
  if ((id && !commission) || (requestId && !request) || (clientId && !client)) return <Loader />;
  // Already converted: go to its commission
  if (request?.commission) return <Navigate replace to={adminPath(`/commissies/${request.commission.id}`)} />;
  return (
    <CommissionForm
      key={commission?.id ?? `new-${requestId ?? clientId ?? ''}`}
      commission={commission}
      request={request}
      client={client && { id: client.id, name: client.name }}
    />
  );
}
