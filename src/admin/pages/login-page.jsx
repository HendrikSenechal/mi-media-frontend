import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/auth.js';
import ErrorMessage from '../components/error-message.jsx';
import Navbar from '../../components/navbar.jsx';
import SnapLogo from '../components/snap-logo.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import background from '../../assets/login.jpg';
import mircoLogo from '../../assets/logo-dark.png';

const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

export default function LoginPage() {
  const { isAuthed, login } = useAuth();
  const { t } = useTranslation(ADMIN_NS);
  // Errors are kept as translation keys, so they follow a language switch
  const [submitError, setSubmitError] = useState(null);
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();
  const adminPath = useAdminPath();
  // Only follow redirects inside this site, in the language chosen here
  const redirectParam = searchParams.get('redirect');
  const redirect = adminPath(redirectParam?.startsWith('/') && !redirectParam.startsWith('//') ? redirectParam : '/dashboard');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { email: '', password: '', remember: false } });

  const onSubmit = async ({ email, password, remember }) => {
    setSubmitError(null);

    const loggedIn = await login(email, password, remember);

    if (loggedIn) {
      navigate(redirect, { replace: true });
    } else {
      setSubmitError('login.failed');
    }
  };

  // Already signed in: skip the form
  if (isAuthed && !isSubmitting) {
    return <Navigate replace to={redirect} />;
  }

  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-cover bg-center px-4 text-neutral-900 admin-dark:text-neutral-100"
      style={{ backgroundImage: `url(${background})` }}
    >
      <div className="absolute inset-0 bg-neutral-950/60" />

      {/* The site's own navbar (logo, menu and its language choice) */}
      <Navbar hideLogo />

      <div className="relative w-full max-w-md rounded-card bg-white admin-dark:bg-neutral-800 p-8 shadow-2xl md:p-10">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <div className="mb-2 flex flex-col items-center text-center">
            <div className="mb-5 flex items-center gap-4">
              <SnapLogo className="h-10 w-auto" />
              <span className="h-10 w-px bg-neutral-200 admin-dark:bg-neutral-700" />
              <img src={mircoLogo} alt="Mirco Photo" className="h-15 w-15" />
            </div>
            <h1 className="text-2xl font-bold">{t('login.title')}</h1>
            <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('login.subtitle')}</p>
          </div>

          <ErrorMessage error={submitError && t(submitError)} />

          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-semibold">{t('login.email')}</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder={t('login.emailPlaceholder')}
              disabled={isSubmitting}
              {...register('email', {
                required: 'login.emailRequired',
                pattern: { value: EMAIL_PATTERN, message: 'login.emailInvalid' },
              })}
              className="w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 px-3 py-2 outline-none transition focus:border-gold-300 disabled:bg-neutral-100 admin-dark:disabled:bg-neutral-900"
            />
            {errors.email && <p className="mt-1 text-sm text-red-600 admin-dark:text-red-400">{t(errors.email.message)}</p>}
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-semibold">{t('login.password')}</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder={t('login.passwordPlaceholder')}
              disabled={isSubmitting}
              {...register('password', { required: 'login.passwordRequired' })}
              className="w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 px-3 py-2 outline-none transition focus:border-gold-300 disabled:bg-neutral-100 admin-dark:disabled:bg-neutral-900"
            />
            {errors.password && <p className="mt-1 text-sm text-red-600 admin-dark:text-red-400">{t(errors.password.message)}</p>}
          </div>

          <label className="flex cursor-pointer items-center justify-center gap-2 text-sm">
            <input type="checkbox" {...register('remember')} className="size-4 shrink-0 accent-gold-300" />
            {t('login.remember')}
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2.5 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70"
          >
            {isSubmitting ? t('login.submitting') : t('login.submit')}
          </button>
        </form>
      </div>
    </div>
  );
}
