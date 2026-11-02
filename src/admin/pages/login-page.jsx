import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/auth.js';
import ErrorMessage from '../components/error-message.jsx';
import Navbar from '../../components/navbar.jsx';
import SnapLogo from '../components/snap-logo.jsx';
import PrintPile from '../components/print-pile.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import mircoLogo from '../../assets/logo-dark.png';

const inputClass =
  'w-full rounded-item border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 outline-none transition focus:border-gold-300 focus:bg-white disabled:bg-neutral-100';

const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

export default function LoginPage() {
  const { isAuthed, login } = useAuth();
  const { t } = useTranslation(ADMIN_NS);
  // Errors are kept as translation keys, so they follow a language switch
  const [submitError, setSubmitError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = `${t('title')} - ${t('login.submit')}`;
  }, [t]);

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
    // One screen, never scrolling: the prints fill it, the card lies on top
    <div className="relative flex h-dvh items-center justify-center overflow-hidden bg-white px-4 text-neutral-900">
      <PrintPile />

      {/* The site's own navbar (menu and its language choice), without its logo */}
      <Navbar hideLogo />

      {/* The logos on a small card of their own, top left, shaped like the login card */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-3 rounded-item bg-white px-5 py-2.5 shadow-2xl shadow-black/30 sm:top-6 sm:left-6">
        <SnapLogo className="h-6 w-auto" />
        <span className="h-7 w-px bg-neutral-200" />
        <img src={mircoLogo} alt="Mirco Photo" className="h-6 w-auto" />
      </div>

      <main className="relative w-full max-w-md rounded-[3rem_0.5rem] bg-white px-8 py-10 shadow-2xl shadow-black/30 md:px-10 md:py-12">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3 sm:gap-4">
          <div className="mb-2 flex flex-col items-center text-center sm:mb-4">
            <h1 className="text-2xl font-bold sm:text-3xl">{t('login.title')}</h1>
            <p className="mt-1 text-sm text-neutral-500">{t('login.subtitle')}</p>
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
              className={inputClass}
            />
            {errors.email && <p className="mt-1 text-sm text-red-600">{t(errors.email.message)}</p>}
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
              className={inputClass}
            />
            {errors.password && <p className="mt-1 text-sm text-red-600">{t(errors.password.message)}</p>}
          </div>

          <label className="flex cursor-pointer items-center justify-center gap-2 text-sm text-neutral-500">
            <input type="checkbox" {...register('remember')} className="size-4 shrink-0 accent-neutral-500" />
            {t('login.remember')}
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 cursor-pointer rounded-item bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2.5 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70"
          >
            {isSubmitting ? t('login.submitting') : t('login.submit')}
          </button>
        </form>
      </main>
    </div>
  );
}
