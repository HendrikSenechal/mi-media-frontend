import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { Building2, MapPin, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import AddressSearch from '../components/address-search.jsx';
import { ClientPhotoEditor } from '../components/client-photo.jsx';
import ErrorMessage from '../components/error-message.jsx';
import Field from '../components/field.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { clientErrors, clientFieldError, formatEnterpriseNumber, formatTelephone } from '../clients.js';
import { invalidProps, useFieldErrors } from '../validation.js';
import { clientFromRequest, requestName } from '../requests.js';

const COUNTRIES = ['BE', 'NL', 'FR', 'DE', 'LU'];

const EMPTY = {
  type: 'company',
  name: '',
  contactName: '',
  email: '',
  telephone: '',
  street: '',
  houseNumber: '',
  postalCode: '',
  city: '',
  country: 'BE',
  latitude: null,
  longitude: null,
  website: '',
  enterpriseNumber: '',
  notes: '',
  isActive: true,
};

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const selectClass =
  'w-full cursor-pointer rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-white admin-dark:bg-neutral-800 px-3 py-2 outline-none transition focus:border-gold-300';

// The saved client as form values (empty strings instead of null)
const toValues = (client) =>
  Object.fromEntries(
    Object.keys(EMPTY).map((key) => {
      const value = client[key];
      if (key === 'enterpriseNumber') return [key, value ? formatEnterpriseNumber(value) : ''];
      if (key === 'telephone') return [key, value ? formatTelephone(value) : ''];
      if (key === 'latitude' || key === 'longitude' || key === 'isActive') return [key, value];
      return [key, value ?? ''];
    }),
  );

function ClientForm({ client, fromRequest }) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const navigate = useNavigate();
  const { mutate } = useSWRConfig();
  const creating = !client;
  const [values, setValues] = useState(client ? toValues(client) : { ...EMPTY, ...(fromRequest && clientFromRequest(fromRequest)) });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check, setServerError } = useFieldErrors(clientErrors, values);
  const company = values.type === 'company';
  const hasLocation = values.latitude !== null && values.longitude !== null;

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  // Typing in the address by hand: its coordinates no longer match
  const setAddress = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value, latitude: null, longitude: null }));

  const pickAddress = (item) =>
    setValues((v) => ({
      ...v,
      street: item.street ?? '',
      houseNumber: item.houseNumber ?? '',
      postalCode: item.postalCode ?? '',
      city: item.city ?? '',
      country: item.country ?? 'BE',
      latitude: item.latitude,
      longitude: item.longitude,
    }));

  const submit = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setSaving(true);
    setError(null);
    // Company-only fields are emptied for a private person; an empty field
    // is sent as null ("no value")
    const body = Object.fromEntries(
      Object.entries({
        ...values,
        contactName: company ? values.contactName : '',
        website: company ? values.website : '',
        enterpriseNumber: company ? values.enterpriseNumber : '',
      }).map(([key, value]) => [key, typeof value === 'string' && !value.trim() ? null : value]),
    );
    try {
      const saved = creating
        ? await api.post('clients', { arg: { ...body, ...(fromRequest && { requestId: fromRequest.id }) } })
        : await api.patch('clients', { arg: { id: client.id, ...body } });
      await mutate((key) => typeof key === 'string' && (key.startsWith('clients') || key.startsWith('requests')), undefined, { revalidate: true });
      navigate(adminPath(`/klanten/${saved.id}`), { replace: true });
    } catch (err) {
      // A mistake in one field shows there; anything else above the form
      const fieldError = clientFieldError(err);
      if (fieldError) setServerError(...fieldError);
      else setError(err);
      setSaving(false);
    }
  };

  const backTo = adminPath(fromRequest ? `/aanvragen/${fromRequest.id}` : creating ? '/klanten' : `/klanten/${client.id}`);

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex min-w-0 items-center gap-4">
          {/* The photo saves on its own, like on the client's page */}
          {!creating && <ClientPhotoEditor client={client} onError={setError} />}
          <h1 className="min-w-0 break-words text-2xl font-bold">{creating ? t('clients.newTitle') : t('clients.editTitle', { name: client.name })}</h1>
        </div>
        <div className="flex gap-3">
          <Link to={backTo} className="rounded-full border border-neutral-300 admin-dark:border-neutral-600 px-5 py-2 font-semibold transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
            {t('clients.cancel')}
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70"
          >
            {saving ? t('settings.saving') : t('clients.save')}
          </button>
        </div>
      </div>

      {error && <ErrorMessage error={error} />}

      {fromRequest && (
        <p className="rounded-item border border-gold-200/60 bg-gold-50/40 admin-dark:bg-white/5 px-4 py-3 text-sm">
          {t('clients.fromRequest', { name: requestName(fromRequest) })}
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="flex flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
          <h2 className="text-lg font-bold">{t('clients.details')}</h2>

          <div className="flex rounded-full border border-neutral-200 admin-dark:border-neutral-700 p-0.5 self-start" role="radiogroup" aria-label={t('clients.fields.type')}>
            {['company', 'private'].map((type) => {
              const Icon = type === 'company' ? Building2 : User;
              return (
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
                  {t(`clients.types.${type}`)}
                </button>
              );
            })}
          </div>

          <Field id="client-name" label={company ? t('clients.fields.companyName') : t('clients.fields.privateName')} error={errors.name}>
            <input id="client-name" {...invalidProps('client-name', errors.name)} value={values.name} onChange={set('name')} maxLength={255} className={inputClass} />
          </Field>
          {company && (
            <Field id="client-contact" label={t('clients.fields.contactName')}>
              <input id="client-contact" value={values.contactName} onChange={set('contactName')} maxLength={255} className={inputClass} />
            </Field>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="client-email" label={t('clients.fields.email')} error={errors.email}>
              <input id="client-email" {...invalidProps('client-email', errors.email)} type="email" value={values.email} onChange={set('email')} maxLength={255} className={inputClass} />
            </Field>
            <Field id="client-phone" label={t('clients.fields.telephone')} error={errors.telephone}>
              <input id="client-phone" {...invalidProps('client-phone', errors.telephone)} type="tel" value={values.telephone} onChange={set('telephone')} maxLength={30} placeholder="09 123 45 67" className={inputClass} />
            </Field>
          </div>
          {company && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="client-website" label={t('clients.fields.website')} error={errors.website}>
                <input id="client-website" {...invalidProps('client-website', errors.website)} value={values.website} onChange={set('website')} maxLength={255} placeholder="mircophoto.com" className={inputClass} />
              </Field>
              <Field id="client-enterprise" label={t('clients.fields.enterpriseNumber')} error={errors.enterpriseNumber}>
                <input id="client-enterprise" {...invalidProps('client-enterprise', errors.enterpriseNumber)} value={values.enterpriseNumber} onChange={set('enterpriseNumber')} maxLength={20} placeholder="0123.456.749" className={inputClass} />
              </Field>
            </div>
          )}
          <Field id="client-notes" label={t('clients.fields.notes')}>
            <textarea id="client-notes" rows={4} value={values.notes} onChange={set('notes')} maxLength={5000} className={`${inputClass} resize-y`} />
          </Field>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={values.isActive} onChange={set('isActive')} className="size-4 accent-gold-300" />
            {t('clients.fields.isActive')}
          </label>
        </section>

        <section className="flex flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
          <h2 className="text-lg font-bold">{t('clients.fields.address')}</h2>
          <AddressSearch onSelect={pickAddress} disabled={saving} initialQuery={fromRequest?.billingAddress ?? ''} />
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem]">
            <Field id="client-street" label={t('clients.fields.street')}>
              <input id="client-street" value={values.street} onChange={setAddress('street')} maxLength={255} className={inputClass} />
            </Field>
            <Field id="client-number" label={t('clients.fields.houseNumber')}>
              <input id="client-number" value={values.houseNumber} onChange={setAddress('houseNumber')} maxLength={20} className={inputClass} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-[7rem_minmax(0,1fr)_8rem]">
            <Field id="client-postal" label={t('clients.fields.postalCode')} error={errors.postalCode}>
              <input id="client-postal" {...invalidProps('client-postal', errors.postalCode)} value={values.postalCode} onChange={setAddress('postalCode')} maxLength={20} className={inputClass} />
            </Field>
            <Field id="client-city" label={t('clients.fields.city')}>
              <input id="client-city" value={values.city} onChange={setAddress('city')} maxLength={255} className={inputClass} />
            </Field>
            <Field id="client-country" label={t('clients.fields.country')}>
              <select id="client-country" value={values.country} onChange={setAddress('country')} className={selectClass}>
                {[...new Set([...COUNTRIES, values.country])].map((code) => (
                  <option key={code} value={code}>{t(`clients.countries.${code}`, { defaultValue: code })}</option>
                ))}
              </select>
            </Field>
          </div>
          <p className={`flex items-center gap-1.5 text-xs ${hasLocation ? 'text-green-700 admin-dark:text-green-400' : 'text-neutral-500 admin-dark:text-neutral-400'}`}>
            <MapPin className="size-3.5" />
            {hasLocation ? t('clients.locationKnown') : t('clients.locationUnknown')}
          </p>
        </section>
      </div>
    </form>
  );
}

/** A new client (/klanten/nieuw) or an existing one (/klanten/:id/bewerken). */
export default function ClientEditPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const requestId = !id && /^\d+$/.test(searchParams.get('aanvraag') ?? '') ? searchParams.get('aanvraag') : null;
  const adminPath = useAdminPath();
  const { data: client, error } = useSWR(id ? `clients/${id}` : null, api.getById);
  const { data: request, error: requestError } = useSWR(requestId ? `requests/${requestId}` : null, api.getById);

  if (requestId) {
    if (requestError) return <div className="p-6"><ErrorMessage error={requestError} /></div>;
    if (!request) return <Loader />;
    return <ClientForm key={`request-${request.id}`} fromRequest={request} />;
  }
  if (!id) return <ClientForm />;
  if (error?.response?.status === 404) return <Navigate replace to={adminPath('/klanten')} />;
  if (error) return <div className="p-6"><ErrorMessage error={error} /></div>;
  if (!client) return <Loader />;
  return <ClientForm key={client.id} client={client} />;
}
