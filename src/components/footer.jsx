import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ReferencesCarousel from './home/references-carousel.jsx';
import LanguageSwitcher from './general/language-switcher.jsx';
import SocialLinks from './general/social-links.jsx';
import { useContact } from '../api/site.js';
import { ADMIN_URL } from '../lib/admin-url.js';

export default function Footer() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const contact = useContact();
  const [newsletterStatus, setNewsletterStatus] = useState(null); // null | 'sending' | 'success' | 'error'
  const { lang } = useParams();

  const sitemapLinks = [
    { label: t('navbar.home'), href: `/${lang}/` },
    { label: t('navbar.nightlife'), href: `/${lang}/foto/nightlife` },
    { label: t('navbar.event'), href: `/${lang}/foto/event` },
    { label: t('navbar.wedding'), href: `/${lang}/foto/wedding` },
    { label: t('navbar.about'), href: `/${lang}/about` },
    { label: t('navbar.contact'), href: `/${lang}/contact` },
    // Webapp login, on its own address in production; nofollow keeps
    // crawlers off it
    { label: t('footer.login'), href: `${ADMIN_URL}/${lang}/login`, rel: 'nofollow' },
  ];

  const legalLinks = [
    { label: t('footer.privacyPolicy'), href: `/${lang}/privacy-policy` },
    { label: t('footer.disclaimer'), href: `/${lang}/disclaimer` },
    { label: t('footer.cookiePolicy'), href: `/${lang}/cookie-policy` },
  ];

  // Mails the sign-up to the site owner via public/subscribe.php.
  async function handleNewsletterSubmit(e) {
    e.preventDefault();
    setNewsletterStatus('sending');
    try {
      const res = await fetch('/subscribe.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ email, lang, page: window.location.pathname }).toString(),
      });
      if (!res.ok) throw new Error(`subscribe.php responded ${res.status}`);
      setNewsletterStatus('success');
      setEmail('');
    } catch (err) {
      console.error('Error:', err);
      setNewsletterStatus('error');
    }
  }

  return (
    <footer id="footer" className="bg-neutral-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="mb-10 text-left">
          <p className="text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
            {t('footer.ctaTitle')}
          </p>
          <p className="mt-2 text-sm text-gray-400">
            {t('footer.ctaSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-12 sm:grid-cols-5">
          {/* Navigation */}
          <div className="flex flex-col items-center gap-1 text-center sm:items-start sm:text-left">
            <span className="mb-1 text-sm font-bold text-white uppercase">
              {t('footer.sitemap')}
            </span>
            {sitemapLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                rel={link.rel}
                className="w-fit pb-1 uppercase text-white/60 transition-colors duration-200 hover:text-white"
              >
                <span className="link-underline">{link.label}</span>
              </a>
            ))}
          </div>

          {/* Legal */}
          <div className="flex flex-col items-center gap-1 text-center sm:items-start sm:text-left">
            <span className="mb-1 text-sm font-bold text-white uppercase">
              {t('footer.legal')}
            </span>
            {legalLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="w-fit pb-1 uppercase text-white/60 transition-colors duration-200 hover:text-white"
              >
                <span className="link-underline">{link.label}</span>
              </a>
            ))}
          </div>

          {/* Contact */}
          <div className="flex flex-col text-white/60 items-center gap-1 text-center sm:items-start sm:text-left">
            <span className="mb-1 text-sm font-bold text-white uppercase">
              {t('footer.contact')}
            </span>
            <a href={`mailto:${contact.email}`} className="nav-link w-fit text-white/60 transition-colors duration-200 hover:text-white">
              {contact.email}
            </a>
            <span>{contact.vat}</span>
            <SocialLinks className="mt-3 gap-4" linkClassName="text-gray-300 hover:text-white" iconClassName="h-4.5 w-4.5" />
          </div>

          {/* Newsletter & language */}
          <div className="flex flex-col items-center gap-5 text-center sm:col-span-2 sm:items-end sm:text-right">
            <span className="text-sm font-bold text-white uppercase">
              {t('footer.newsletterTitle')}
            </span>

            <form
              onSubmit={handleNewsletterSubmit}
              className="flex w-full max-w-sm items-center gap-3"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label={t('footer.newsletterPlaceholder')}
                autoComplete="email"
                placeholder={t('footer.newsletterPlaceholder')}
                className="flex-1 bg-[#141416] border border-gray-500 rounded-full px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-gold-300 transition"
              />
              <button
                type="submit"
                disabled={newsletterStatus === 'sending'}
                aria-label={t('footer.newsletterButton')}
                className="shrink-0 cursor-pointer disabled:cursor-wait disabled:opacity-60 w-11 h-11 rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 text-white flex items-center justify-center transition"
              >
                <ArrowRight className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
              </button>
            </form>
            {(newsletterStatus === 'success' || newsletterStatus === 'error') && (
              <p role="status" className={`-mt-3 text-xs ${newsletterStatus === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                {t(newsletterStatus === 'success' ? 'footer.newsletterSuccess' : 'footer.newsletterError')}
              </p>
            )}

            <LanguageSwitcher variant="dark" />
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-10">
        <div className="max-w-7xl mx-auto px-6">
          <ReferencesCarousel />
        </div>
      </div>

      <div className="gold-bg py-1 text-center text-xs text-white">
        © 2026 Mirco Photo
      </div>
    </footer>
  );
}
