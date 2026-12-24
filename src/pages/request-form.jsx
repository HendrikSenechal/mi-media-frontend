import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm, Controller, useFieldArray, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { ArrowLeft, ArrowRight, Building2, Check, Mail, Plus, Receipt, User, X } from 'lucide-react';
import DateTimePickerField from '../components/general/datetime-picker.jsx';
import LocationPickerField from '../components/general/location-picker.jsx';
import logo from '../assets/logo-dark.png';

// A form of its own, apart from the website: a link that's sent to people.
// Step 1 who they are, step 2 their company (if any), step 3 their event. /aanvraag/<token> is a client's
// own link: step 1 comes filled in with what we know of them, and the
// request lands on that client in the webapp.

const API_URL = import.meta.env.VITE_API_URL;
const EMPTY_DAY = { start: '', end: '' };
// What each step checks before the next one
const STEP_FIELDS = {
  1: ['firstName', 'surname', 'email', 'phone'],
  2: ['companyName', 'vatNumber', 'billingAddress'],
};

const isValidVat = (value) => /^[A-Z]{2}[0-9A-Z]{8,12}$/i.test(value.replace(/[.\s-]/g, ''));

const fieldClass =
  'w-full rounded-xl border border-neutral-300 bg-neutral-100 px-4 py-3 text-neutral-900 placeholder-neutral-400 transition focus:border-gold-200/60 focus:outline-none focus:ring-1 focus:ring-gold-200/60';
const errorFieldClass = '!border-red-500 !bg-red-500/5 focus:!border-red-500 focus:!ring-red-500';
const GRADIENT = 'linear-gradient(to right, var(--color-gold-100), var(--color-gold-200), var(--color-gold-300))';
const STEPS = [1, 2, 3];
// One gradient over all the stripes: each shows its own part of it. The
// gradient is as wide as the stripes and their gaps (gap-2) together, and a
// position of i/(count-1) lines part i up under stripe i
const stripeStyle = (n) => ({
  backgroundImage: GRADIENT,
  backgroundSize: `calc(${STEPS.length * 100}% + ${(STEPS.length - 1) * 0.5}rem) 100%`,
  backgroundPosition: `${((n - 1) / (STEPS.length - 1)) * 100}% 0`,
});
const backClass = 'flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 font-semibold text-neutral-600 transition hover:bg-neutral-100';
const primaryClass =
  'flex cursor-pointer items-center gap-2 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-6 py-2.5 font-bold text-white shadow-lg shadow-gold-300/20 transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';

function ErrorText({ error }) {
  return error?.message ? <p className="mt-1 text-xs text-red-500">{error.message}</p> : null;
}

/** An input with its icon on the left. */
function IconInput({ Icon, error, ...props }) {
  return (
    <div>
      <div className="relative">
        <Icon className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-200" />
        <input {...props} className={`pl-10 ${fieldClass} ${error ? errorFieldClass : ''}`} />
      </div>
      <ErrorText error={error} />
    </div>
  );
}

/** One day of the event: from, until. */
function DayRow({ index, control, errors, trigger, t, onRemove, canRemove }) {
  const start = useWatch({ control, name: `eventDays.${index}.start` });
  const end = useWatch({ control, name: `eventDays.${index}.end` });
  const dayErrors = errors.eventDays?.[index] || {};

  // A later start can put the end before it
  useEffect(() => {
    if (start && end) trigger(`eventDays.${index}.end`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  return (
    <div className="relative rounded-2xl border border-neutral-300 p-2">
      {canRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={t('contactform.removeDay')}
          className="absolute -right-2 -top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-neutral-900/10 bg-white text-neutral-500 transition hover:border-red-400 hover:text-red-500"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {['start', 'end'].map((part) => (
          <div key={part}>
            <Controller
              name={`eventDays.${index}.${part}`}
              control={control}
              render={({ field }) => (
                <DateTimePickerField
                  dark={false}
                  value={field.value}
                  onChange={field.onChange}
                  error={dayErrors[part]}
                  placeholder={t(part === 'start' ? 'contactform.dayStart' : 'contactform.dayEnd')}
                  {...(part === 'end' && { minValue: start })}
                />
              )}
            />
            <ErrorText error={dayErrors[part]} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RequestFormPage() {
  const { t, i18n } = useTranslation();
  const { token } = useParams();
  const [step, setStep] = useState(1);
  // Their own link: loading, filled in, or no longer valid
  const [client, setClient] = useState(token ? 'loading' : null);
  const [status, setStatus] = useState(null);
  const trapRef = useRef(null);
  // The places picked for the two addresses, for the webapp (the text is what counts)
  const placesRef = useRef({ billing: null, location: null });

  const schema = z
    .object({
      firstName: z.string().trim().min(1, t('contactform.errors.firstNameRequired')),
      surname: z.string().trim().min(1, t('contactform.errors.surnameRequired')),
      email: z.string().trim().email(t('contactform.errors.emailInvalid')),
      phone: z.string().min(1, t('contactform.errors.phoneRequired')).refine(isValidPhoneNumber, t('contactform.errors.phoneInvalid')),
      hasCompany: z.boolean(),
      companyName: z.string().optional(),
      vatNumber: z.string().optional(),
      billingAddress: z.string().optional(),
      message: z.string(),
      location: z.string().optional(),
      eventDays: z.array(z.object({ start: z.string().optional(), end: z.string().optional() })),
    })
    .superRefine((d, ctx) => {
      const issue = (path, message) => ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });
      if (d.hasCompany) {
        if (!d.companyName?.trim()) issue(['companyName'], t('contactform.errors.companyNameRequired'));
        const vat = d.vatNumber?.trim();
        if (vat && !isValidVat(vat)) issue(['vatNumber'], t('contactform.errors.vatInvalid'));
      }
      // Step 2: only checked once they get there
      if (d.message.trim().length < 10) issue(['message'], t('requestForm.errors.eventTooShort'));
      if (!d.location?.trim()) issue(['location'], t('contactform.errors.locationRequired'));
      if (!d.eventDays.length) issue(['eventDays'], t('contactform.errors.atLeastOneDayRequired'));
      d.eventDays.forEach((day, i) => {
        if (!day.start) issue(['eventDays', i, 'start'], t('contactform.errors.startRequired'));
        if (!day.end) issue(['eventDays', i, 'end'], t('contactform.errors.endRequired'));
        else if (day.start && day.end <= day.start) issue(['eventDays', i, 'end'], t('contactform.errors.endAfterStart'));
      });
    });

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      firstName: '',
      surname: '',
      email: '',
      phone: '',
      hasCompany: false,
      companyName: '',
      vatNumber: '',
      billingAddress: '',
      message: '',
      location: '',
      eventDays: [EMPTY_DAY],
    },
  });
  const { fields: dayFields, append: appendDay, remove: removeDay } = useFieldArray({ control, name: 'eventDays' });
  const hasCompany = watch('hasCompany');

  useEffect(() => {
    document.title = `${t('requestForm.title')} | Mirco Photo`;
    // A link for the people it's sent to, not for search engines
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex';
    document.head.appendChild(robots);
    return () => robots.remove();
  }, [t]);

  // Their link: what we know of them, in step 1
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetch(`${API_URL}/requests/form/${encodeURIComponent(token)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data) => {
        if (cancelled) return;
        reset((values) => ({ ...values, ...data, hasCompany: Boolean(data.companyName) }));
        setClient(data);
      })
      .catch(() => !cancelled && setClient('invalid'));
    return () => {
      cancelled = true;
    };
  }, [token, reset]);

  const goTo = (n) => {
    setStep(n);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const next = async () => {
    if (await trigger(STEP_FIELDS[step])) goTo(step + 1);
  };

  const onSubmit = async (data) => {
    setStatus(null);
    const payload = {
      firstName: data.firstName,
      surname: data.surname,
      email: data.email,
      phone: data.phone,
      message: data.message,
      // Where it came from, without their link
      page: `/${i18n.language}/aanvraag`,
      lang: i18n.language,
      location: data.location,
      ...(data.hasCompany && { companyName: data.companyName, vatNumber: data.vatNumber, billingAddress: data.billingAddress }),
    };
    // The email to Mirco Photo, as the contact form sends it, and the request
    // in the webapp: sent when at least one of them arrived
    const sendEmail = fetch('/send_email.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ ...payload, eventDays: JSON.stringify(data.eventDays) }).toString(),
    }).then((res) => {
      if (!res.ok) throw new Error(`send_email.php responded ${res.status}`);
    });
    const saveRequest = fetch(`${API_URL}/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        eventDays: data.eventDays,
        locationPlace: placesRef.current.location ?? undefined,
        ...(data.hasCompany && { billingPlace: placesRef.current.billing ?? undefined }),
        ...(token && client && typeof client === 'object' && { clientToken: token }),
        website: trapRef.current?.value || undefined,
      }),
    }).then((res) => {
      if (!res.ok) throw new Error(`requests responded ${res.status}`);
    });
    const results = await Promise.allSettled([sendEmail, saveRequest]);
    results.filter((r) => r.status === 'rejected').forEach((r) => console.error('Error:', r.reason));
    setStatus(results.every((r) => r.status === 'rejected') ? 'error' : 'sent');
  };

  const known = client && typeof client === 'object';

  return (
    <main className="min-h-screen bg-neutral-200 px-4 py-10 text-neutral-900 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Link to={`/${i18n.language}`} className="mx-auto mb-8 block w-fit">
          <img src={logo} alt="Mirco Photo" className="h-10 w-auto" />
        </Link>

        <div className="rounded-[2rem] bg-white p-6 shadow-2xl shadow-neutral-900/5 sm:p-10">
          {status === 'sent' ? (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-green-500/10 text-green-600">
                <Check className="size-7" />
              </span>
              <h1 className="text-2xl font-bold">{t('requestForm.sentTitle')}</h1>
              <p className="max-w-md text-neutral-600">{t('requestForm.sentText')}</p>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold sm:text-3xl">{known ? t('requestForm.welcome', { name: client.firstName || client.clientName }) : t('requestForm.title')}</h1>
              <p className="mt-1 text-neutral-600">{t(known ? 'requestForm.introKnown' : 'requestForm.intro')}</p>
              {client === 'invalid' && <p className="mt-3 rounded-xl bg-amber-100 px-4 py-2 text-sm text-amber-800">{t('requestForm.invalidLink')}</p>}

              {/* Steps */}
              <ol className="mt-6 mb-6 grid grid-cols-3 gap-2 text-sm font-semibold">
                {STEPS.map((n) => (
                  <li key={n} className={`relative flex items-center gap-2 pt-3 ${step >= n ? 'text-neutral-900' : 'text-neutral-400'}`}>
                    <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-neutral-200" style={step >= n ? stripeStyle(n) : undefined} />
                    <span className={`flex size-6 items-center justify-center rounded-full text-xs ${step > n ? 'bg-linear-to-br from-gold-100 via-gold-200 to-gold-300 text-white' : step === n ? 'bg-neutral-900 text-white' : 'bg-neutral-200'}`}>
                      {step > n ? <Check className="size-3.5" /> : n}
                    </span>
                    {t(`requestForm.steps.${n}`)}
                  </li>
                ))}
              </ol>

              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <input ref={trapRef} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />

                {/* Step 1: who they are. Stays mounted, so the later steps can go back */}
                <div className={step === 1 ? 'space-y-4' : 'hidden'}>
                  {client === 'loading' ? (
                    <p className="py-8 text-center text-sm text-neutral-500">{t('requestForm.loading')}</p>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <IconInput Icon={User} {...register('firstName')} autoComplete="given-name" placeholder={t('contactform.firstName')} error={errors.firstName} />
                        <IconInput Icon={User} {...register('surname')} autoComplete="family-name" placeholder={t('contactform.surname')} error={errors.surname} />
                      </div>
                      <IconInput Icon={Mail} {...register('email')} type="email" autoComplete="email" placeholder={t('contactform.email')} error={errors.email} />
                      <div>
                        <Controller
                          name="phone"
                          control={control}
                          render={({ field }) => (
                            <PhoneInput {...field} international defaultCountry="BE" placeholder={`📞 ${t('contactform.phone')}`} className={`phone-input phone-input-light ${errors.phone ? 'phone-input-error' : ''}`} />
                          )}
                        />
                        <ErrorText error={errors.phone} />
                      </div>

                      <div className="flex justify-end pt-2">
                        <button type="button" onClick={next} className={primaryClass}>
                          {t('requestForm.next')}
                          <ArrowRight className="size-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Step 2: their company, if they ask for one. Stays mounted too */}
                <div className={step === 2 ? 'space-y-4' : 'hidden'}>
                  <label className="relative flex cursor-pointer items-center gap-3 rounded-xl border border-neutral-300 bg-neutral-100 px-4 py-3">
                    <input type="checkbox" checked={hasCompany} onChange={(e) => setValue('hasCompany', e.target.checked)} className="peer sr-only" />
                    {/* Its own box: a white tick on the blue, whatever the browser draws */}
                    <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center rounded-[3px] border border-neutral-500 bg-white text-white transition peer-checked:border-transparent peer-checked:bg-linear-to-br peer-checked:from-gold-100 peer-checked:via-gold-200 peer-checked:to-gold-300 peer-focus-visible:ring-2 peer-focus-visible:ring-gold-200/60">
                      {hasCompany && <Check className="size-3" strokeWidth={3.5} />}
                    </span>
                    <Building2 className="size-5 shrink-0 text-gold-200" />
                    <span>
                      <span className="block font-semibold">{t('requestForm.asCompany')}</span>
                      <span className="block text-xs text-neutral-500">{t('contactform.company.toggleHint')}</span>
                    </span>
                  </label>
                  {hasCompany && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <IconInput Icon={Building2} {...register('companyName')} autoComplete="organization" placeholder={t('contactform.company.name')} error={errors.companyName} />
                        <IconInput Icon={Receipt} {...register('vatNumber')} placeholder={t('contactform.company.vat')} error={errors.vatNumber} />
                      </div>
                      <Controller
                        name="billingAddress"
                        control={control}
                        render={({ field }) => <LocationPickerField dark={false} value={field.value} onChange={field.onChange} onPlace={(place) => (placesRef.current.billing = place)} placeholder={t('contactform.company.address')} />}
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button type="button" onClick={() => goTo(1)} className={backClass}>
                      <ArrowLeft className="size-4" />
                      {t('requestForm.back')}
                    </button>
                    <button type="button" onClick={next} className={primaryClass}>
                      {t('requestForm.next')}
                      <ArrowRight className="size-4" />
                    </button>
                  </div>
                </div>

                {/* Step 3: their event */}
                {step === 3 && (
                  <div className="space-y-4">
                    <Controller
                      name="location"
                      control={control}
                      render={({ field }) => <LocationPickerField dark={false} value={field.value} onChange={field.onChange} onPlace={(place) => (placesRef.current.location = place)} error={errors.location} placeholder={t('contactform.location')} />}
                    />
                    {dayFields.map((field, index) => (
                      <DayRow key={field.id} index={index} control={control} errors={errors} trigger={trigger} t={t} onRemove={() => removeDay(index)} canRemove={dayFields.length > 1} />
                    ))}
                    <ErrorText error={errors.eventDays?.root ?? (errors.eventDays?.message ? errors.eventDays : null)} />
                    <button
                      type="button"
                      onClick={() => appendDay({ ...EMPTY_DAY })}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-3 text-sm font-medium text-white transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400"
                    >
                      <Plus className="size-4" />
                      {t('contactform.addDay')}
                    </button>
                    <div>
                      <textarea {...register('message')} rows={4} placeholder={t('requestForm.event')} className={`${fieldClass} ${errors.message ? errorFieldClass : ''}`} />
                      <ErrorText error={errors.message} />
                    </div>

                    {status === 'error' && <p className="text-center text-sm text-red-500">{t('contactform.submitError')}</p>}

                    <div className="flex items-center justify-between gap-3 pt-2">
                      <button type="button" onClick={() => goTo(2)} className={backClass}>
                        <ArrowLeft className="size-4" />
                        {t('requestForm.back')}
                      </button>
                      <button type="submit" disabled={isSubmitting} className={primaryClass}>
                        {isSubmitting ? t('contactform.submitting') : t('requestForm.send')}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
