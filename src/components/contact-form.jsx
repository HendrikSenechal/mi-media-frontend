import { useForm, Controller, useFieldArray, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import DateTimePickerField from './general/datetime-picker.jsx';
import LocationPickerField from './general/location-picker.jsx';
import GoldButton from './general/gold-button.jsx';
import { useTranslation } from 'react-i18next';
import SectionHeader from './general/section-header.jsx';
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { Building2, CalendarClock, Mail, Plus, Receipt, User, X } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

const EMPTY_DAY = { start: '', end: '' };

// The backend keeps every request for the webapp (Aanvragen), next to the
// email that send_email.php sends
const API_URL = import.meta.env.VITE_API_URL;

// EU VAT number: 2-letter country code + 8-12 digits/letters once dots,
// spaces and dashes are ignored (BE0123.456.789, NL123456789B01, ...).
const isValidVat = (value) => /^[A-Z]{2}[0-9A-Z]{8,12}$/i.test(value.replace(/[.\s-]/g, ''));

// Shared style tokens, matching the reference form.
// The pastel card is a mid-tone dusty rose rather than near-black, so the
// same white/5 + white/40-placeholder overlay that reads fine on the black
// variant is nearly invisible there — "strong" bumps opacity across the
// board for that variant so fields/placeholders stay legible.
const fieldClassDark =
  'rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-white/40 transition focus:border-gold-200/60 focus:outline-none focus:ring-1 focus:ring-gold-200/60';
const fieldClassStrong =
  'rounded-xl border border-white/25 bg-white/15 px-4 py-3 text-white placeholder-white transition focus:border-gold-200/70 focus:outline-none focus:ring-1 focus:ring-gold-200/70';
const fieldClassLight =
  'rounded-xl border border-neutral-300 bg-neutral-100 px-4 py-3 text-neutral-900 placeholder-neutral-400 transition focus:border-gold-200/60 focus:outline-none focus:ring-1 focus:ring-gold-200/60';

/** One "day" row (start datetime + end datetime) inside the event-days field array. */
function EventDayRow({ index, control, errors, trigger, t, onRemove, canRemove, dark, strong }) {
  const start = useWatch({ control, name: `eventDays.${index}.start` });
  const end = useWatch({ control, name: `eventDays.${index}.end` });

  // Re-validate this row's end whenever this row's start changes.
  useEffect(() => {
    if (start && end) {
      trigger(`eventDays.${index}.end`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  const dayErrors = errors.eventDays?.[index] || {};
  const errorTextClass = dark ? 'mt-1 text-xs text-red-400' : 'mt-1 text-xs text-red-500';

  return (
    <div
      className={`relative rounded-2xl border p-4 ${
        strong
          ? 'border-white/25 bg-white/15'
          : dark
            ? 'border-white/10 bg-white/5'
            : 'border-neutral-300 bg-transparent'
      }`}
    >
      {canRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={t('contactform.removeDay', 'Remove day')}
          className={`absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border transition cursor-pointer ${
            dark
              ? 'border-white/20 bg-neutral-900/60 text-white/70 hover:border-red-400 hover:text-red-400'
              : 'border-neutral-900/10 bg-white text-neutral-500 hover:border-red-400 hover:text-red-500'
          }`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Controller
            name={`eventDays.${index}.start`}
            control={control}
            render={({ field }) => (
              <DateTimePickerField
                value={field.value}
                onChange={field.onChange}
                error={dayErrors.start}
                placeholder={t('contactform.dayStart')}
                dark={dark}
                strong={strong}
              />
            )}
          />
          {dayErrors.start && <p className={errorTextClass}>{dayErrors.start.message}</p>}
        </div>

        <div>
          <Controller
            name={`eventDays.${index}.end`}
            control={control}
            render={({ field }) => (
              <DateTimePickerField
                value={field.value}
                onChange={field.onChange}
                error={dayErrors.end}
                placeholder={t('contactform.dayEnd')}
                minValue={start}
                dark={dark}
                strong={strong}
              />
            )}
          />
          {dayErrors.end && <p className={errorTextClass}>{dayErrors.end.message}</p>}
        </div>
      </div>
    </div>
  );
}

/**
 * An optional block of fields behind a switch. The fields stay mounted (and
 * keep what was typed) while collapsed, but are `inert` so they can't be
 * focused, and the schema ignores them unless the switch is on.
 */
function ToggleSection({ id, checked, onToggle, Icon, title, hint, dark, strong, children }) {
  // The black (nightlife) and pastel (wedding) variants keep the same look
  // open or closed.
  const darkRow = 'border-white/10 bg-white/5 text-white/80';
  const strongRow = 'border-white/25 bg-white/15 text-white';
  const rowClass = strong
    ? strongRow
    : dark
      ? darkRow
      : checked
        ? 'border-neutral-300 bg-neutral-100 text-neutral-900'
        : 'border-neutral-300 bg-neutral-100 text-neutral-700';
  const hintClass = strong ? 'text-white/90' : dark ? 'text-white/50' : 'text-neutral-500';
  const trackOff = strong ? 'bg-white/30' : dark ? 'bg-white/15' : 'bg-neutral-300';

  return (
    <div className={`rounded-xl border transition-colors ${rowClass}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-controls={id}
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left"
      >
        <Icon className="h-5 w-5 shrink-0 text-gold-200" aria-hidden="true" />
        <span className="flex-1">
          <span className="block font-semibold">{title}</span>
          <span className={`block text-xs ${hintClass}`}>{hint}</span>
        </span>
        {/* Switch */}
        <span
          aria-hidden="true"
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-gold-200' : trackOff}`}
        >
          <span
            className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`}
          />
        </span>
      </button>

      <div
        id={id}
        inert={!checked}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          checked ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-4 px-4 pb-4 pt-1">{children}</div>
        </div>
      </div>
    </div>
  );
}

// variant: 'white' (default, used almost everywhere), 'black' (nightlife page)
// or 'pastel' (wedding page — tinted to match the bottom of that page's gradient).
// Both 'black' and 'pastel' sit on a dark-enough card that they share the
// light (white-text) styling; only 'white' gets dark text.
// titleClassName/labelClassName pass through to SectionHeader for pages
// (e.g. wedding) that give their section headings their own font/color.
// accentColor overrides the "gold" accent (icons, borders, focus rings,
// selected-day highlight — everywhere `gold-200` is used, including inside
// the date/time/location pickers) by setting the --color-gold-200 CSS
// variable on the card: every `gold-200` utility beneath it already
// compiles to `var(--color-gold-200)`, so this one value re-tints all of
// them at once without touching those components.
// submitColorClassName passes through to GoldButton's colorClassName, for
// pages (e.g. wedding) that want the submit button in their own palette
// instead of the shared gold/blue-violet gradient.
// layout: 'card' (default) wraps the form in a rounded card, for pages where
// it's one section among many; 'page' (contact page) drops the card, uses a
// wider column, tightens the spacing so the whole form (optional sections
// closed) fits on one screen, and makes the title the h1.
export default function ContactForm({
  layout = 'card',
  variant = 'white',
  titleClassName = '',
  labelClassName = '',
  accentColor,
  submitColorClassName,
}) {
  const { t, i18n } = useTranslation();
  const [submitStatus, setSubmitStatus] = useState(null);
  const isPage = layout === 'page';
  const dark = variant !== 'white';
  const strong = variant === 'pastel';
  const fieldClass = strong ? fieldClassStrong : dark ? fieldClassDark : fieldClassLight;

  const schema = z
    .object({
      firstName: z.string().trim().min(1, t('contactform.errors.firstNameRequired')),
      surname: z.string().trim().min(1, t('contactform.errors.surnameRequired')),
      email: z.string().trim().email(t('contactform.errors.emailInvalid')),
      phone: z
        .string()
        .min(1, t('contactform.errors.phoneRequired'))
        .refine(isValidPhoneNumber, t('contactform.errors.phoneInvalid')),
      message: z.string().trim().min(10, t('contactform.errors.messageTooShort')),

      hasCompany: z.boolean(),
      companyName: z.string().optional(),
      vatNumber: z.string().optional(),
      billingAddress: z.string().optional(),

      hasDates: z.boolean(),
      location: z.string().optional(),
      eventDays: z
        .array(
          z.object({
            // "YYYY-MM-DDTHH:MM", zero-padded so plain string comparison
            // below already sorts chronologically.
            start: z.string().optional(),
            end: z.string().optional(),
          }),
        )
        .optional(),
    })
    // Fields in a toggled-off section are ignored.
    .superRefine((d, ctx) => {
      const issue = (path, message) => ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

      if (d.hasCompany) {
        if (!d.companyName?.trim()) issue(['companyName'], t('contactform.errors.companyNameRequired'));
        const vat = d.vatNumber?.trim();
        if (vat && !isValidVat(vat)) issue(['vatNumber'], t('contactform.errors.vatInvalid'));
      }

      if (d.hasDates) {
        if (!d.location?.trim()) issue(['location'], t('contactform.errors.locationRequired'));

        const days = d.eventDays || [];
        if (days.length === 0) issue(['eventDays'], t('contactform.errors.atLeastOneDayRequired'));

        days.forEach((day, i) => {
          if (!day.start) issue(['eventDays', i, 'start'], t('contactform.errors.startRequired'));
          if (!day.end) issue(['eventDays', i, 'end'], t('contactform.errors.endRequired'));
          else if (day.start && day.end <= day.start) issue(['eventDays', i, 'end'], t('contactform.errors.endAfterStart'));
        });
      }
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
    mode: 'onBlur',
    defaultValues: {
      firstName: '',
      surname: '',
      email: '',
      phone: '',
      message: '',
      hasCompany: false,
      companyName: '',
      vatNumber: '',
      billingAddress: '',
      hasDates: false,
      location: '',
      eventDays: [EMPTY_DAY],
    },
  });

  const {
    fields: dayFields,
    append: appendDay,
    remove: removeDay,
  } = useFieldArray({ control, name: 'eventDays' });

  const hasCompany = watch('hasCompany');
  const hasDates = watch('hasDates');

  // Spam trap: a field people never see, which bots fill in
  const trapRef = useRef(null);
  // The places picked for the two addresses, for the webapp (the text is what counts)
  const placesRef = useRef({ billing: null, location: null });

  const onSubmit = async (data) => {
    setSubmitStatus(null);
    try {
      // Only send the optional sections that are switched on. eventDays is
      // an array of objects, so it's serialized for x-www-form-urlencoded.
      const payload = {
        firstName: data.firstName,
        surname: data.surname,
        email: data.email,
        phone: data.phone,
        message: data.message,
        page: window.location.pathname,
        lang: i18n.language,
        ...(data.hasCompany && {
          companyName: data.companyName,
          vatNumber: data.vatNumber,
          billingAddress: data.billingAddress,
        }),
        ...(data.hasDates && {
          location: data.location,
          eventDays: JSON.stringify(data.eventDays || []),
        }),
      };
      // Absolute path: the form lives under /:lang/contact, and the PHP
      // script is served from the site root (public/send_email.php).
      const sendEmail = fetch('/send_email.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(payload).toString(),
      }).then((res) => {
        if (!res.ok) throw new Error(`send_email.php responded ${res.status}`);
      });
      // The same request as JSON (eventDays as a real list) for the webapp
      const saveRequest = API_URL
        ? fetch(`${API_URL}/requests`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            ...(data.hasDates && { eventDays: data.eventDays || [], locationPlace: placesRef.current.location ?? undefined }),
            ...(data.hasCompany && { billingPlace: placesRef.current.billing ?? undefined }),
            website: trapRef.current?.value || undefined,
          }),
        }).then((res) => {
          if (!res.ok) throw new Error(`requests responded ${res.status}`);
        })
        : Promise.reject(new Error('No API configured'));
      // Sent when at least one of the two arrived: the email or the webapp
      const results = await Promise.allSettled([sendEmail, saveRequest]);
      results.filter((r) => r.status === 'rejected').forEach((r) => console.error('Error:', r.reason));
      if (results.every((r) => r.status === 'rejected')) throw results[0].reason;
      setSubmitStatus('success');
      reset({ ...data, eventDays: [EMPTY_DAY] });
    } catch (err) {
      console.error('Error:', err);
      setSubmitStatus('error');
    }
  };

  const inputClass = (field) =>
    `w-full ${fieldClass} ${
      errors[field] ? '!border-red-500 !bg-red-500/5 focus:!border-red-500 focus:!ring-red-500' : ''
    }`;

  const errorTextClass = dark ? 'mt-1 text-xs text-red-400' : 'mt-1 text-xs text-red-500';

  const ErrorText = ({ field }) =>
    errors[field] ? <p id={`${field}-error`} role="alert" className={errorTextClass}>{errors[field].message}</p> : null;

  // A field's name for screen readers (the placeholder is only a hint), and
  // its error linked to it when there is one. (From the HS Studio site.)
  const describe = (field, label) => ({
    'aria-label': label,
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  });

  const cardBgClass = {
    black: 'bg-neutral-900 shadow-neutral-900/20',
    white: 'bg-neutral-200 shadow-neutral-900/5',
    // No flat fill — darkens/saturates whatever part of the page's own
    // gradient sits behind the card, same treatment as the WorkSection
    // bands above it on the wedding page, so it reads as the same surface.
    // Matches WorkSection's own backdrop-brightness-90 exactly (an earlier
    // custom 85% read visibly darker-tinted than those bands).
    pastel: 'bg-transparent backdrop-brightness-90 backdrop-saturate-150 shadow-rose-900/10',
  }[variant];

  return (
    <section>
      <div className={`mx-auto max-w-7xl px-6 md:px-10 ${isPage ? '' : 'pt-20 pb-40'}`} data-aos="fade-up">
        <div
          className={isPage ? 'mx-auto max-w-5xl' : `mx-auto max-w-4xl rounded-[2.5rem] p-8 shadow-2xl sm:p-12 ${cardBgClass}`}
          style={accentColor ? { '--color-gold-200': accentColor } : undefined}
        >
          <SectionHeader
            as={isPage ? 'h1' : 'h2'}
            label={t('contactform.title')}
            title={t('contactform.subtitle')}
            dark={dark}
            titleClassName={titleClassName}
            labelClassName={labelClassName}
            {...(isPage && { className: 'mb-6 md:mb-8' })}
          />

          <form onSubmit={handleSubmit(onSubmit)} noValidate className={isPage ? 'space-y-4' : 'space-y-6'} data-aos="fade-up">
            <input ref={trapRef} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
            {/* Name fields */}
            <div className={`grid md:grid-cols-2 ${isPage ? 'grid-cols-2 gap-4' : 'grid-cols-1 gap-6'}`}>
              <div>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-200" aria-hidden="true" />
                  <input
                    {...register('firstName')}
                    {...describe('firstName', t('contactform.firstName'))}
                    autoComplete="given-name"
                    placeholder={t('contactform.firstName')}
                    className={`pl-10 ${inputClass('firstName')}`}
                  />
                </div>
                <ErrorText field="firstName" />
              </div>
              <div>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-200" aria-hidden="true" />
                  <input
                    {...register('surname')}
                    {...describe('surname', t('contactform.surname'))}
                    autoComplete="family-name"
                    placeholder={t('contactform.surname')}
                    className={`pl-10 ${inputClass('surname')}`}
                  />
                </div>
                <ErrorText field="surname" />
              </div>
            </div>

            {/* Email + phone, each on its own row */}
            <div className={isPage ? 'space-y-4' : 'space-y-6'}>
              <div>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-200" aria-hidden="true" />
                  <input
                    {...register('email')}
                    {...describe('email', t('contactform.email'))}
                    autoComplete="email"
                    type="email"
                    placeholder={t('contactform.email')}
                    className={`pl-10 ${inputClass('email')}`}
                  />
                </div>
                <ErrorText field="email" />
              </div>

              {/* Phone field */}
              <div>
                <Controller
                  name="phone"
                  control={control}
                  render={({ field }) => (
                    <PhoneInput
                      {...field}
                      {...describe('phone', t('contactform.phone'))}
                      autoComplete="tel"
                      international
                      defaultCountry="BE"
                      placeholder={`📞 ${t('contactform.phone')}`}
                      className={`phone-input ${!dark ? 'phone-input-light' : strong ? 'phone-input-strong' : ''} ${
                        errors.phone ? 'phone-input-error' : ''
                      }`}
                    />
                  )}
                />
                <ErrorText field="phone" />
              </div>
            </div>

            {/* Optional: company / invoicing details */}
            <ToggleSection
              id="contact-company"
              checked={hasCompany}
              onToggle={() => setValue('hasCompany', !hasCompany)}
              Icon={Building2}
              title={t('contactform.company.toggle')}
              hint={t('contactform.company.toggleHint')}
              dark={dark}
              strong={strong}
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <div className="relative">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-200" aria-hidden="true" />
                    <input
                      {...register('companyName')}
                      {...describe('companyName', t('contactform.company.name'))}
                      placeholder={t('contactform.company.name')}
                      autoComplete="organization"
                      className={`pl-10 ${inputClass('companyName')}`}
                    />
                  </div>
                  <ErrorText field="companyName" />
                </div>
                <div>
                  <div className="relative">
                    <Receipt className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gold-200" aria-hidden="true" />
                    <input
                      {...register('vatNumber')}
                      {...describe('vatNumber', t('contactform.company.vat'))}
                      placeholder={t('contactform.company.vat')}
                      className={`pl-10 ${inputClass('vatNumber')}`}
                    />
                  </div>
                  <ErrorText field="vatNumber" />
                </div>
              </div>
              <Controller
                name="billingAddress"
                control={control}
                render={({ field }) => (
                  <LocationPickerField
                    value={field.value}
                    onChange={field.onChange}
                    onPlace={(place) => (placesRef.current.billing = place)}
                    placeholder={t('contactform.company.address')}
                    dark={dark}
                    strong={strong}
                  />
                )}
              />
            </ToggleSection>

            {/* Optional: when and where */}
            <ToggleSection
              id="contact-dates"
              checked={hasDates}
              onToggle={() => setValue('hasDates', !hasDates)}
              Icon={CalendarClock}
              title={t('contactform.dates.toggle')}
              hint={t('contactform.dates.toggleHint')}
              dark={dark}
              strong={strong}
            >
              <div>
                <Controller
                  name="location"
                  control={control}
                  render={({ field }) => (
                    <LocationPickerField
                      value={field.value}
                      onChange={field.onChange}
                      onPlace={(place) => (placesRef.current.location = place)}
                      error={errors.location}
                      placeholder={t('contactform.location')}
                      dark={dark}
                      strong={strong}
                    />
                  )}
                />
                {/* LocationPickerField shows its own error message */}
              </div>

              {dayFields.map((field, index) => (
                <EventDayRow
                  key={field.id}
                  index={index}
                  control={control}
                  errors={errors}
                  trigger={trigger}
                  t={t}
                  onRemove={() => removeDay(index)}
                  canRemove={dayFields.length > 1}
                  dark={dark}
                  strong={strong}
                />
              ))}

              {errors.eventDays?.message && (
                <p className={errorTextClass}>{errors.eventDays.message}</p>
              )}

              <button
                type="button"
                onClick={() => appendDay({ ...EMPTY_DAY })}
                className={`flex w-full items-center justify-center gap-2 rounded-xl border border-gold-200/60 px-4 py-3 text-sm font-medium transition hover:border-gold-200/80 cursor-pointer ${
                  dark ? `bg-gold-200/30 hover:bg-gold-200/45 ${strong ? 'text-white' : 'text-gold-200'}` : 'bg-neutral-100 text-gold-200'
                }`}
              >
                <Plus className="h-4 w-4 text-gold-200" />
                {t('contactform.addDay', 'Add another date')}
              </button>
            </ToggleSection>

            {/* Message - always required */}
            <div>
              <textarea
                {...register('message')}
                {...describe('message', t('contactform.message'))}
                rows={isPage ? 3 : 4}
                placeholder={t('contactform.message')}
                className={inputClass('message')}
              />
              <ErrorText field="message" />
            </div>

            {submitStatus === 'success' && (
              <p role="status" className={`text-center text-sm ${dark ? 'text-green-400' : 'text-green-600'}`}>
                {t('contactform.success')}
              </p>
            )}
            {submitStatus === 'error' && (
              <p role="alert" className={`text-center text-sm ${dark ? 'text-red-400' : 'text-red-500'}`}>
                {t('contactform.submitError')}
              </p>
            )}

            <div className={`flex justify-center ${isPage ? 'pt-2' : 'pt-6'}`}>
              <GoldButton
                label={isSubmitting ? t('contactform.submitting') : t('contactform.submit')}
                disabled={isSubmitting}
                colorClassName={submitColorClassName}
              />
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}