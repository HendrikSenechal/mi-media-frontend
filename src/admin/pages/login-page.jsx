import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../contexts/auth.js';
import ErrorMessage from '../components/error-message.jsx';
import logo from '../../assets/logo-dark.png';
import background from '../../assets/landing/event.jpg';

const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

export default function LoginPage() {
  const { isAuthed, login } = useAuth();
  const [submitError, setSubmitError] = useState(null);
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();
  // Only follow redirects inside this site
  const redirectParam = searchParams.get('redirect');
  const redirect = redirectParam?.startsWith('/') && !redirectParam.startsWith('//') ? redirectParam : '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { email: '', password: '' } });

  const onSubmit = async ({ email, password }) => {
    setSubmitError(null);

    const loggedIn = await login(email, password);

    if (loggedIn) {
      navigate(redirect, { replace: true });
    } else {
      setSubmitError('Ongeldig e-mailadres of wachtwoord.');
    }
  };

  // Already signed in: skip the form
  if (isAuthed && !isSubmitting) {
    return <Navigate replace to={redirect} />;
  }

  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-cover bg-center px-4"
      style={{ backgroundImage: `url(${background})` }}
    >
      <div className="absolute inset-0 bg-neutral-950/60" />

      <div className="relative w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl md:p-10">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <div className="mb-2 text-center">
            <img src={logo} alt="Mirco Photo" className="mx-auto mb-2 h-24 w-auto" draggable="false" />
            <h1 className="text-2xl font-bold">Welkom terug</h1>
            <p className="text-sm text-neutral-500">Log in om toegang te krijgen tot je account</p>
          </div>

          <ErrorMessage error={submitError} />

          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-semibold">E-mail</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="jouw@email.be"
              disabled={isSubmitting}
              {...register('email', {
                required: 'E-mail is verplicht',
                pattern: { value: EMAIL_PATTERN, message: 'Ongeldig e-mailadres' },
              })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 outline-none transition focus:border-gold-300 focus:ring-2 focus:ring-gold-300/25 disabled:bg-neutral-100"
            />
            {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-semibold">Wachtwoord</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Voer je wachtwoord in"
              disabled={isSubmitting}
              {...register('password', { required: 'Wachtwoord is verplicht' })}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 outline-none transition focus:border-gold-300 focus:ring-2 focus:ring-gold-300/25 disabled:bg-neutral-100"
            />
            {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 cursor-pointer rounded-full bg-linear-to-r from-gold-100 to-gold-400 px-5 py-2.5 font-bold text-white shadow-lg shadow-gold-300/20 transition hover:from-gold-500 hover:to-gold-200 disabled:cursor-wait disabled:opacity-70"
          >
            {isSubmitting ? 'Aan het inloggen...' : 'Inloggen'}
          </button>
        </form>
      </div>
    </div>
  );
}
