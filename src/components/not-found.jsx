import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Seo from './general/seo.jsx';

export default function NotFound() {
  const { t, i18n } = useTranslation();
  // Rendered as the router's errorElement, outside the /:lang routes, so
  // the language comes from i18next rather than the URL.
  const lang = i18n.language?.startsWith('en') ? 'en' : 'nl';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center">
      <Seo page="notFound" />
      <p className="gold-text mb-4 text-8xl font-black uppercase tracking-tight md:text-9xl">
        404
      </p>

      <h1 className="text-2xl font-black uppercase tracking-tight text-neutral-950 md:text-3xl">
        {t('notFound.title', 'Page not found')}
      </h1>

      <p className="mt-3 max-w-sm text-sm text-neutral-500 md:text-base">
        {t('notFound.copy', 'The page you are looking for does not exist or may have moved.')}
      </p>

      <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row">
        <Link
          to="/"
          className="text-sm font-bold uppercase tracking-wide text-neutral-600 transition hover:text-neutral-950"
        >
          ← {t('notFound.backHome', 'Back home')}
        </Link>

        <Link
          to={`/${lang}/contact`}
          className="inline-flex bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 items-center justify-center rounded-full px-6 py-3 text-sm font-bold uppercase tracking-tight text-white text-shadow-xs text-shadow-black/30 transition duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-gold-300/30"
        >
          {t('notFound.cta', 'Book a session')}
        </Link>
      </div>
    </div>
  );
}
