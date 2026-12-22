import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSWRConfig } from 'swr';
import { Camera, CircleCheck, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from './error-message.jsx';
import UserAvatar from './user-avatar.jsx';
import AvatarCropDialog from './avatar-crop-dialog.jsx';
import HomeAddressField from './home-address-field.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useUnsaved } from '../contexts/unsaved.js';
import { dangerClass } from '../buttons.js';
import { GREEN_TEXT } from '../tones.js';

const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const MIN_PASSWORD = 8;

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 disabled:bg-neutral-100 admin-dark:disabled:bg-neutral-900';
const buttonClass =
  'cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';

// Label, input and its validation message; `error` holds a translation key
function Field({ id, label, error, inputProps }) {
  const { t } = useTranslation(ADMIN_NS);

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <input id={id} {...inputProps} className={inputClass} aria-invalid={Boolean(error) || undefined} />
      {error && <p className="mt-1 text-sm text-red-600 admin-dark:text-red-400">{t(error.message)}</p>}
    </div>
  );
}

function Saved({ children }) {
  return (
    <span className={`flex items-center gap-1.5 text-sm ${GREEN_TEXT}`} role="status">
      <CircleCheck className="size-4" />
      {children}
    </span>
  );
}

// The backend answers in English; the errors you can fix yourself get their
// own text in the webapp's language
function apiError(err, known) {
  return known[err?.response?.status] ?? err;
}

function ProfileForm({ user }) {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({ defaultValues: { name: user.name, lastname: user.lastname, email: user.email } });
  useUnsaved(isDirty);

  // Follows the account when it changes elsewhere (e.g. another tab)
  useEffect(() => {
    reset({ name: user.name, lastname: user.lastname, email: user.email });
  }, [user.name, user.lastname, user.email, reset]);

  const onSubmit = async (values) => {
    setError(null);
    setSaved(false);

    try {
      const updated = await api.patch('users', { arg: { id: 'me/profile', ...values } });
      await mutate('users/me', updated, { revalidate: false });
      setSaved(true);
    } catch (err) {
      setError(apiError(err, { 409: t('settings.account.emailTaken') }));
    }
  };

  const required = 'settings.account.required';

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {error && <ErrorMessage error={error} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="account-name"
          label={t('settings.account.name')}
          error={errors.name}
          inputProps={{ autoComplete: 'given-name', disabled: isSubmitting, ...register('name', { required, validate: (v) => v.trim() !== '' || required }) }}
        />
        <Field
          id="account-lastname"
          label={t('settings.account.lastname')}
          error={errors.lastname}
          inputProps={{ autoComplete: 'family-name', disabled: isSubmitting, ...register('lastname', { required, validate: (v) => v.trim() !== '' || required }) }}
        />
      </div>
      <Field
        id="account-email"
        label={t('settings.account.email')}
        error={errors.email}
        inputProps={{
          type: 'email',
          autoComplete: 'email',
          disabled: isSubmitting,
          ...register('email', { required, pattern: { value: EMAIL_PATTERN, message: 'settings.account.emailInvalid' } }),
        }}
      />

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={isSubmitting || !isDirty} className={`${buttonClass} disabled:cursor-not-allowed disabled:opacity-50`}>
          {isSubmitting ? t('settings.saving') : t('settings.account.saveProfile')}
        </button>
        {saved && !isDirty && <Saved>{t('settings.account.profileSaved')}</Saved>}
      </div>
    </form>
  );
}

function PasswordForm() {
  const { t } = useTranslation(ADMIN_NS);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm({ defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });
  // Not for the current one alone: a browser may fill that in by itself
  useUnsaved(Boolean(dirtyFields.newPassword || dirtyFields.confirmPassword));

  const onSubmit = async ({ currentPassword, newPassword }) => {
    setError(null);
    setSaved(false);

    try {
      await api.patch('users', { arg: { id: 'me/password', currentPassword, newPassword } });
      reset();
      setSaved(true);
    } catch (err) {
      setError(apiError(err, { 400: t('settings.account.wrongPassword') }));
    }
  };

  const required = 'settings.account.required';

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {error && <ErrorMessage error={error} />}

      <Field
        id="account-current-password"
        label={t('settings.account.currentPassword')}
        error={errors.currentPassword}
        inputProps={{ type: 'password', autoComplete: 'current-password', disabled: isSubmitting, ...register('currentPassword', { required }) }}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="account-new-password"
          label={t('settings.account.newPassword')}
          error={errors.newPassword}
          inputProps={{
            type: 'password',
            autoComplete: 'new-password',
            disabled: isSubmitting,
            ...register('newPassword', { required, minLength: { value: MIN_PASSWORD, message: 'settings.account.passwordTooShort' } }),
          }}
        />
        <Field
          id="account-confirm-password"
          label={t('settings.account.confirmPassword')}
          error={errors.confirmPassword}
          inputProps={{
            type: 'password',
            autoComplete: 'new-password',
            disabled: isSubmitting,
            ...register('confirmPassword', {
              required,
              validate: (v) => v === getValues('newPassword') || 'settings.account.passwordMismatch',
            }),
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={isSubmitting} className={buttonClass}>
          {isSubmitting ? t('settings.saving') : t('settings.account.savePassword')}
        </button>
        {saved && <Saved>{t('settings.account.passwordSaved')}</Saved>}
      </div>
    </form>
  );
}

// Profile picture: choose a photo, crop and zoom it, upload the square
function AvatarForm({ user }) {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const choose = (e) => {
    const chosen = e.target.files?.[0];
    // Allows choosing the same file again later
    e.target.value = '';
    if (!chosen) return;
    setError(null);
    setFile(chosen);
  };

  const upload = async (cropped) => {
    setBusy(true);
    setError(null);
    try {
      const updated = await api.putFile('users', { arg: { path: 'me/avatar', file: cropped } });
      await mutate('users/me', updated, { revalidate: false });
      setFile(null);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.deleteById('users', { arg: 'me/avatar' });
      await mutate('users/me');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const secondary =
    'flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 admin-dark:border-neutral-700 px-4 py-1.5 text-sm font-medium transition disabled:cursor-wait disabled:opacity-60';

  return (
    <div className="mb-8 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-5">
        <UserAvatar user={user} className="size-20 text-2xl" />
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">{t('settings.account.photo')}</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className={`${secondary} hover:bg-neutral-100 admin-dark:hover:bg-white/10`}>
              <Camera className="size-4" />
              {user.avatarUrl ? t('settings.account.photoChange') : t('settings.account.photoChoose')}
            </button>
            {user.avatarUrl && (
              <button
                type="button"
                onClick={remove}
                disabled={busy}
                className={`${secondary} ${dangerClass}`}
              >
                <Trash2 className="size-4" />
                {t('settings.account.photoRemove')}
              </button>
            )}
          </div>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" onChange={choose} className="hidden" />
        </div>
      </div>
      {error && <ErrorMessage error={error} />}

      {file && <AvatarCropDialog file={file} saving={busy} onCancel={() => !busy && setFile(null)} onSave={upload} />}
    </div>
  );
}

/** Account card on the settings screen: picture, name and email, and a new password. */
/**
 * Where you leave from for a job, for its route and travel costs. Saved
 * with its button, like the other forms.
 */
function HomeAddressForm({ user }) {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const stored = { address: user.address ?? null, latitude: user.latitude ?? null, longitude: user.longitude ?? null };
  const [home, setHome] = useState(stored);
  const changed = home.address !== stored.address;
  useUnsaved(changed);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const updated = await api.patch('users', { arg: { id: 'me/profile', ...home } });
      await mutate('users/me', updated, { revalidate: false });
      setSaved(true);
    } catch (err) {
      setError(apiError(err, {}));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4 border-t border-neutral-200 pt-6 admin-dark:border-neutral-700 2xl:border-t-0 2xl:border-l 2xl:pt-0 2xl:pl-10">
      {error && <ErrorMessage error={error} />}
      <HomeAddressField
        id="account-address"
        value={home}
        onChange={(next) => {
          setHome(next);
          setSaved(false);
        }}
        disabled={busy}
      />
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy || !changed} className={`${buttonClass} disabled:cursor-not-allowed disabled:opacity-50`}>
          {busy ? t('settings.saving') : t('settings.account.saveAddress')}
        </button>
        {saved && !busy && !changed && <Saved>{t('settings.account.addressSaved')}</Saved>}
      </div>
    </form>
  );
}

export default function AccountSettings({ user }) {
  const { t } = useTranslation(ADMIN_NS);

  if (!user) return null;

  return (
    <section className="rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <h2 className="text-lg font-bold">{t('settings.account.title')}</h2>
      <p className="mb-5 text-sm text-neutral-500 admin-dark:text-neutral-400">{t('settings.account.help')}</p>

      <AvatarForm user={user} />

      {/* Details and address, beside the password; on a large screen all three side by side */}
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-10 2xl:grid-cols-3">
        <div className="flex flex-col gap-6 2xl:contents">
          <ProfileForm user={user} />
          <HomeAddressForm user={user} />
        </div>
        <div className="border-t border-neutral-200 admin-dark:border-neutral-700 pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
          <PasswordForm />
        </div>
      </div>
    </section>
  );
}
