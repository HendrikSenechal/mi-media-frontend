import { useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { Plus, Sparkles, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import AssignmentFields from '../components/assignment-fields.jsx';
import ClientSelect from '../components/client-select.jsx';
import CommissionLocation from '../components/commission-location.jsx';
import ErrorMessage from '../components/error-message.jsx';
import Field from '../components/field.jsx';
import Loader from '../components/loader.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { useLeave } from '../trail.js';
import {
  CATEGORIES,
  COMMISSION_STATUSES,
  assignmentErrors,
  assignmentToInput,
  assignmentToValues,
  categoryFromPage,
  commissionErrors,
  newPeriod,
  periodsFromRequest,
  requestedPeriods,
} from '../commissions.js';
import { invalidProps, useFieldErrors } from '../validation.js';
import { dangerFilledClass } from '../buttons.js';
import { useConfirm } from '../contexts/confirm.js';
import { requestName } from '../requests.js';
import { useUnsavedValues } from '../contexts/unsaved.js';
import Select from '../components/select.jsx';
import RequestPanel from '../components/request-panel.jsx';
import ScreenshotFill from '../components/screenshot-fill.jsx';
import { mapsAvailable, placeAsLocation, searchPlaces } from '../google-maps.js';
import DateInput from '../components/date-input.jsx';

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';

// Every cached list or view that a commission shows up in
const isAffectedKey = (key) => typeof key === 'string' && ['commissions', 'requests', 'clients', 'fiscal-years', 'locations'].some((prefix) => key.startsWith(prefix));

// A job in the form: its key in the list, its id once saved, and its values
let nextJob = 0;
const toJob = (assignment, values = assignmentToValues(assignment)) => ({ key: nextJob++, id: assignment?.id ?? null, saved: assignment ?? null, values });
// A new job; from a request, with the days it asked for
const newJob = (request) => toJob(null, { ...assignmentToValues(null), periods: request ? periodsFromRequest(request) : [newPeriod()] });
// A job on a day picked in the calendar, from 10:00 to 18:00
const dayJob = (day) => toJob(null, { ...assignmentToValues(null), periods: [{ startAt: `${day}T10:00`, endAt: `${day}T18:00` }] });

// A job as read from screenshots: its kind, title, days and price
const readJob = (job) =>
  toJob(null, {
    ...assignmentToValues(null),
    type: job.type,
    title: job.title ?? '',
    amount: job.amount ?? '',
    periods: job.periods.length ? job.periods : [newPeriod()],
  });

// Jobs read from a request, over the ones in the form: those keep what was
// filled in already (who does it, the fee...), and none are lost
const mergeJobs = (jobs, read) => [
  ...read.map((job, i) =>
    jobs[i]
      ? { ...jobs[i], values: { ...jobs[i].values, type: job.type, title: job.title ?? jobs[i].values.title, periods: job.periods.length ? job.periods : jobs[i].values.periods } }
      : readJob(job),
  ),
  ...jobs.slice(read.length),
];

// A Google Maps place for what was read, as a location that's only saved
// with the commission (the same place again gives the saved one): by the address when there is one (a
// venue's name alone finds the wrong place too often), named after the
// venue; none when Maps is off or finds nothing
async function placeFor({ name, address }, language) {
  const query = address ?? name;
  if (!query || !mapsAvailable()) return null;
  try {
    const [place] = await searchPlaces(query, language);
    if (!place) return null;
    const location = await placeAsLocation(place.placeId, language);
    return { ...location, name: name ?? location.name };
  } catch {
    return null;
  }
}

// Where a request says it is: a saved location with that name, else a place
// from Google Maps. Not for just a city: that's no place to go to yet
async function placeOfRequest(text, language) {
  try {
    const saved = await api.getAll(`locations?search=${encodeURIComponent(text)}`);
    const same = saved.find((location) => location.name.toLowerCase() === text.trim().toLowerCase());
    if (same) return same;
  } catch {
    // Google Maps may still know it
  }
  const place = await placeFor({ name: null, address: text }, language);
  return place?.street ? place : null;
}

// The commission's and its jobs' errors together: a job's as job3.title
function formErrors(values) {
  const errors = commissionErrors(values);
  values.jobs.forEach((job) => {
    for (const [field, key] of Object.entries(assignmentErrors(job.values))) errors[`job${job.key}.${field}`] = key;
  });
  return errors;
}
// One job's errors, from the form's
function jobErrors(errors, job) {
  const prefix = `job${job.key}.`;
  return Object.fromEntries(Object.entries(errors).filter(([field]) => field.startsWith(prefix)).map(([field, key]) => [field.slice(prefix.length), key]));
}

const toValues = (commission) => ({
  client: commission.client,
  title: commission.title,
  description: commission.description ?? '',
  category: commission.category,
  status: commission.status,
  location: commission.location ?? null,
  invoiceNumber: commission.invoiceNumber ?? '',
  invoicedAt: commission.invoicedAt ?? '',
  paidAt: commission.paidAt ?? '',
  jobs: commission.assignments.map((assignment) => toJob(assignment)),
});

// A new commission's starting values, from a request, a client or a day
// picked in the calendar
function startValues(request, client, day) {
  return {
    client: request?.client ?? client ?? null,
    title: request ? (request.companyName ? `${request.companyName}` : requestName(request)) : '',
    description: request?.message ?? '',
    category: request ? categoryFromPage(request.page) : 'other',
    status: 'new',
    location: null,
    invoiceNumber: '',
    invoicedAt: '',
    paidAt: '',
    // The days and hours a request asks for, in a first job
    jobs: day ? [dayJob(day)] : request && requestedPeriods(request).length ? [newJob(request)] : [],
  };
}

function CommissionForm({ commission, request, client, day }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const leave = useLeave();
  const { mutate } = useSWRConfig();
  const creating = !commission;
  const [values, setValues] = useState(commission ? toValues(commission) : startValues(request, client, day));
  // What the screenshots (or the request) said but the form couldn't take: an
  // unknown client, a place not found, the agent's notes. From a request the
  // form is filled in from the start: to check as well
  const [read, setRead] = useState(request ? { clientInfo: {}, locationInfo: {}, locationFound: true, jobs: values.jobs, notes: null, start: true } : null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check } = useFieldErrors(formErrors, values);
  const { allowLeave, rebase } = useUnsavedValues(values);
  const confirm = useConfirm();

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  // The place a request names, filled in too (unless one was chosen meanwhile)
  const requestPlace = request?.location;
  useEffect(() => {
    if (!requestPlace) return undefined;
    let cancelled = false;
    placeOfRequest(requestPlace, i18n.language).then((location) => {
      if (cancelled) return;
      if (location) {
        setValues((v) => (v.location ? v : { ...v, location }));
        // Filled in by itself: not an edit to lose
        rebase((start) => ({ ...start, location }));
      } else setRead((current) => (current?.start ? { ...current, locationFound: false, locationInfo: { address: requestPlace } } : current));
    });
    return () => {
      cancelled = true;
    };
  }, [requestPlace, i18n.language, rebase]);

  // Fills in what the screenshots or the request said; a field stays as it is when they
  // said nothing about it
  const fillFrom = async (result) => {
    const location = result.location ?? (await placeFor(result.locationInfo, i18n.language));
    setValues((v) => ({
      ...v,
      client: result.client ?? v.client,
      title: result.title ?? v.title,
      description: result.description ?? v.description,
      category: result.category ?? v.category,
      location: location ?? v.location,
      jobs: request ? mergeJobs(v.jobs, result.jobs) : result.jobs.length ? result.jobs.map(readJob) : v.jobs,
    }));
    setRead({ ...result, locationFound: Boolean(location) });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setSaving(true);
    setError(null);
    const bodyWith = (location) => ({
      clientId: values.client.id,
      title: values.title.trim(),
      description: values.description.trim() || null,
      category: values.category,
      status: values.status,
      locationId: location?.id ?? null,
      invoiceNumber: values.invoiceNumber.trim() || null,
      invoicedAt: values.invoicedAt || null,
      paidAt: values.paidAt || null,
    });
    try {
      // A place that was filled in is saved as a location now
      const { location } = values;
      const body = bodyWith(location && !location.id ? await api.post('locations', { arg: location }) : location);
      const saved = creating
        ? await api.post('commissions', { arg: { ...body, ...(request && { requestId: request.id }) } })
        : await api.patch('commissions', { arg: { id: commission.id, ...body } });
      // Then its jobs: the new ones made, the changed ones saved, the removed ones gone
      const kept = new Set(values.jobs.map((job) => job.id));
      for (const assignment of commission?.assignments ?? []) {
        if (!kept.has(assignment.id)) await api.deleteById('commissions/assignments', { arg: assignment.id });
      }
      for (const job of values.jobs) {
        const input = assignmentToInput(job.values);
        const before = commission?.assignments.find((a) => a.id === job.id);
        if (!job.id) await api.post(`commissions/${saved.id}/assignments`, { arg: input });
        else if (JSON.stringify(input) !== JSON.stringify(assignmentToInput(assignmentToValues(before)))) {
          await api.patch('commissions/assignments', { arg: { id: job.id, ...input } });
        }
      }
      await mutate(isAffectedKey, undefined, { revalidate: true });
      allowLeave();
      leave.finish(adminPath(`/commissies/${saved.id}`));
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!(await confirm({ message: t('commissions.deleteConfirm', { title: commission.title }), confirmLabel: t('common.delete') }))) return;
    setSaving(true);
    setError(null);
    try {
      await api.deleteById('commissions', { arg: commission.id });
      allowLeave();
      leave.toOrigin(adminPath('/commissies'));
      await mutate(isAffectedKey, undefined, { revalidate: true });
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  // Done follows by itself once everyone is paid: not to choose
  const statuses = COMMISSION_STATUSES.filter((status) => status !== 'done' || commission?.status === 'done');
  const backTo = adminPath(
    request ? `/aanvragen/${request.id}` : commission ? `/commissies/${commission.id}` : day ? `/commissies/kalender?maand=${day.slice(0, 7)}` : '/commissies',
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">{creating ? t('commissions.newTitle') : t('clients.editTitle', { name: commission.title })}</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link {...leave.backLink(backTo)} className="rounded-full border border-neutral-300 admin-dark:border-neutral-600 px-5 py-2 font-semibold transition hover:bg-neutral-100 admin-dark:hover:bg-white/10">
            {t('clients.cancel')}
          </Link>
          <button type="submit" disabled={saving} className="cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70">
            {saving ? t('settings.saving') : t('clients.save')}
          </button>
          {/* Not once it's booked in a closed quarter */}
          {!creating && !commission.locked && (
            <button type="button" onClick={remove} disabled={saving} className={`flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 font-bold transition disabled:cursor-wait disabled:opacity-70 ${dangerFilledClass}`}>
              <Trash2 className="size-4" />
              {t('clients.delete')}
            </button>
          )}
        </div>
      </div>

      {creating && !request && <ScreenshotFill onRead={fillFrom} />}
      {read && <ReadSummary read={read} request={request} onClose={() => setRead(null)} />}
      {error && <ErrorMessage error={error} />}

      <section className="grid gap-6 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <Field id="commission-client" label={t('commissions.fields.client')} error={errors.client}>
            <ClientSelect id="commission-client" invalid={invalidProps('commission-client', errors.client)} value={values.client} onChange={(c) => setValues((v) => ({ ...v, client: c }))} disabled={Boolean(request?.client)} />
          </Field>

          <Field id="commission-title" label={t('commissions.fields.title')} error={errors.title}>
            <input id="commission-title" {...invalidProps('commission-title', errors.title)} value={values.title} onChange={set('title')} maxLength={255} className={inputClass} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="commission-category" label={t('commissions.fields.category')}>
              <Select id="commission-category" value={values.category} onChange={(value) => set('category')({ target: { value } })} options={CATEGORIES.map((category) => ({ value: category, label: t(`commissions.categories.${category}`) }))} />
            </Field>
            <Field id="commission-status" label={t('commissions.fields.status')}>
              <Select id="commission-status" value={values.status} onChange={(value) => set('status')({ target: { value } })} options={statuses.map((status) => ({ value: status, label: t(`commissions.statuses.${status}`) }))} />
            </Field>
          </div>
          <Field id="commission-description" label={t('commissions.fields.description')}>
            <textarea id="commission-description" rows={4} value={values.description} onChange={set('description')} maxLength={5000} className={`${inputClass} resize-y`} />
          </Field>

          {/* Invoiced and paid later, in the accountant's software: only when editing */}
          {!creating && (
            <Field id="commission-invoice-number" label={t('commissions.fields.invoiceNumber')}>
              <input id="commission-invoice-number" value={values.invoiceNumber} onChange={set('invoiceNumber')} maxLength={50} className={inputClass} />
            </Field>
          )}
          {!creating && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="commission-invoiced" label={t('commissions.fields.invoicedAt')}>
                <DateInput id="commission-invoiced" value={values.invoicedAt} onChange={set('invoicedAt')} className={inputClass} />
              </Field>
              <Field id="commission-paid" label={t('commissions.fields.paidAt')} error={errors.paidAt}>
                <DateInput id="commission-paid" {...invalidProps('commission-paid', errors.paidAt)} value={values.paidAt} onChange={set('paidAt')} className={inputClass} />
              </Field>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col">
          <h2 className="mb-1 text-sm font-semibold">{t('commissions.fields.location')}</h2>
          <CommissionLocation value={values.location} onChange={(location) => setValues((v) => ({ ...v, location }))} initialSearch={request?.location ?? ''} />
        </div>
      </section>

      <Jobs
        jobs={values.jobs}
        location={values.location}
        request={request}
        locked={Boolean(commission?.locked)}
        errors={errors}
        onChange={(jobs) => setValues((v) => ({ ...v, jobs: typeof jobs === 'function' ? jobs(v.jobs) : jobs }))}
      />

      {request ? <RequestPanel id={request.id} onRead={fillFrom} /> : commission?.requestId && <RequestPanel id={commission.requestId} />}
    </form>
  );
}

/**
 * After reading screenshots or a request: what was filled in, and what wasn't (a client
 * that isn't saved yet, a place not found, what's still to ask).
 */
function ReadSummary({ read, request, onClose }) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { clientInfo, locationInfo } = read;
  const who = [clientInfo.name, clientInfo.contactName, clientInfo.email, clientInfo.phone].filter(Boolean);
  const where = [locationInfo.name, locationInfo.address].filter(Boolean).join(', ');
  const lines = [
    !request && !read.client && who.length > 0 && { key: 'client', text: t('commissions.fromScreenshots.newClient', { who: who.join(' · ') }), link: adminPath('/klanten/nieuw') },
    !request && !read.client && who.length === 0 && { key: 'noClient', text: t('commissions.fromScreenshots.noClient') },
    !read.locationFound && where && { key: 'location', text: t('commissions.fromScreenshots.noLocation', { where }) },
    read.jobs.length === 0 && { key: 'jobs', text: t('commissions.fromScreenshots.noJobs') },
    read.notes && { key: 'notes', text: read.notes },
  ].filter(Boolean);

  return (
    <div className="flex items-start gap-3 rounded-item border border-gold-200/60 bg-gold-300/10 px-4 py-3 text-sm">
      <Sparkles className="mt-0.5 size-4 shrink-0 text-gold-200" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-semibold">{t(request ? 'requests.filled' : 'commissions.fromScreenshots.filled')}</p>
        {lines.length > 0 && (
          <ul className="list-disc pl-4">
            {lines.map((line) => (
              <li key={line.key}>
                {line.text}
                {line.link && (
                  <>
                    {' '}
                    <Link to={line.link} target="_blank" className="font-semibold underline underline-offset-2">
                      {t('commissions.fromScreenshots.addClient')}
                    </Link>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <button type="button" onClick={onClose} aria-label={t('commissions.clear')} className="cursor-pointer text-neutral-400 transition hover:text-neutral-700 admin-dark:hover:text-white">
        ×
      </button>
    </div>
  );
}

/**
 * The commission's jobs below it, a card each with all its fields; saved with
 * the commission. Those of a request start with the days it asked for.
 */
function Jobs({ jobs, location, request, errors, onChange, locked }) {
  const { t } = useTranslation(ADMIN_NS);
  const update = (key) => (values) => onChange((list) => list.map((job) => (job.key === key ? { ...job, values } : job)));

  return (
    <>
      {jobs.map((job, i) => (
        <article key={job.key} className="flex flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="min-w-0 truncate text-lg font-bold">
              {i + 1}. {job.values.title.trim() || t('commissions.newAssignment')}
            </h2>
            {/* A saved job of a closed quarter stays */}
            {!(locked && job.id) && (
              <button
                type="button"
                onClick={() => onChange((list) => list.filter((other) => other.key !== job.key))}
                aria-label={t('commissions.deleteAssignment')}
                title={t('commissions.deleteAssignment')}
                className="-mr-2 flex size-9 shrink-0 cursor-pointer items-center justify-center text-[#e41e3f] transition hover:text-[#c41935] admin-dark:text-[#ff5c75] admin-dark:hover:text-[#ff8a9b]"
              >
                <X className="size-5" />
              </button>
            )}
          </div>
          <AssignmentFields values={job.values} onChange={update(job.key)} errors={jobErrors(errors, job)} idPrefix={`job${job.key}`} destination={location} saved={job.saved} />
        </article>
      ))}

      {/* As on the commission's page: none yet, and adding one */}
      <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-neutral-300 admin-dark:border-neutral-600 p-8 text-center">
        {jobs.length === 0 && (
          <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">
            {request ? t('commissions.noAssignmentsFromRequest') : t('commissions.noAssignments')}
          </p>
        )}
        <button
          type="button"
          onClick={() => onChange((list) => [...list, newJob(request)])}
          className="flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400"
        >
          <Plus className="size-4" />
          {t('commissions.addAssignment')}
        </button>
      </div>
    </>
  );
}

/** /commissies/nieuw (?aanvraag=12, ?klant=3 or ?dag=2027-06-12) or /commissies/:id/bewerken. */
export default function CommissionEditPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const adminPath = useAdminPath();
  const requestId = !id && /^\d+$/.test(searchParams.get('aanvraag') ?? '') ? searchParams.get('aanvraag') : null;
  const clientId = !id && /^\d+$/.test(searchParams.get('klant') ?? '') ? searchParams.get('klant') : null;
  // A day clicked in the calendar
  const day = !id && /^\d{4}-\d{2}-\d{2}$/.test(searchParams.get('dag') ?? '') ? searchParams.get('dag') : null;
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
      key={commission?.id ?? `new-${requestId ?? clientId ?? day ?? ''}`}
      commission={commission}
      request={request}
      client={client && { id: client.id, name: client.name }}
      day={day}
    />
  );
}
