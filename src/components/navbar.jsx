import { useState, useEffect } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, House, Menu, X } from 'lucide-react';

import LanguageSwitcher from './general/language-switcher.jsx';
import SocialLinks from './general/social-links.jsx';
import { contact } from '../api/site.js';
import logo from '../assets/logo.png';
import logoDark from '../assets/logo-dark.png';
import nightlifeImg from '../assets/landing/nightlife.jpg';
import eventImg from '../assets/landing/event.jpg';
import weddingImg from '../assets/landing/wedding.jpg';

const cx = (...c) => c.filter(Boolean).join(' ');

// Pages with a white background: these get the grey logo instead of the white one.
const LIGHT_PAGES = ['/about', '/contact', '/foto/event'];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState('');
  const { lang } = useParams();
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const lightPage = LIGHT_PAGES.some((p) => pathname.replace(/\/$/, '').endsWith(p));
  // On a light page that opens with a dark hero (event & corporate), keep the
  // white logo until the hero has scrolled out from under it.
  const [overHero, setOverHero] = useState(false);
  useEffect(() => {
    if (!lightPage) return undefined;
    const update = () => {
      const hero = document.querySelector('[data-nav-hero]');
      // 80px: bottom edge of the logo (pt-4 + h-16 bar, logo h-20).
      setOverHero(Boolean(hero) && hero.getBoundingClientRect().bottom > 80);
    };
    update();
    // The page is lazy-loaded, so the hero may mount after the navbar.
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [lightPage, pathname]);

  const darkLogo = menuOpen || (lightPage && !overHero);

  // Lock body scroll while the menu is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const navLinks = [
    { href: `/${lang}/`, label: t('navbar.home') },
    { href: `/${lang}/about`, label: t('navbar.about') },
    { href: `/${lang}/contact`, label: t('navbar.contact') },
  ];

  const fotoLinks = [
    { href: `/${lang}/foto/event`, label: t('navbar.event'), img: eventImg },
    { href: `/${lang}/foto/nightlife`, label: t('navbar.nightlife'), img: nightlifeImg },
    { href: `/${lang}/foto/wedding`, label: t('navbar.wedding'), img: weddingImg },
  ];

  const legalLinks = [
    { label: t('footer.privacyPolicy'), href: `/${lang}/privacy-policy` },
    { label: t('footer.disclaimer'), href: `/${lang}/disclaimer` },
    { label: t('footer.cookiePolicy'), href: `/${lang}/cookie-policy` },
  ];

  function handleNewsletterSubmit(e) {
    e.preventDefault();
    setEmail('');
  }

  return (
    <nav className="pointer-events-none fixed inset-x-0 top-0 z-50">
      <div className="relative z-50 flex h-16 items-center justify-between pt-4 px-2 md:px-9">
        {/* Logo */}
        <a
          href={`/${lang}/`}
          className="group pointer-events-auto relative inline-block h-20 w-20"
        >
          <img
            src={logo}
            alt="Mirco Photo"
            className={cx(
              'absolute inset-0 block h-20 w-20 transition duration-300 group-hover:scale-105',
              darkLogo ? 'opacity-0' : 'opacity-100',
            )}
          />
          <img
            src={logoDark}
            alt="Mirco Photo"
            className={cx(
              'absolute inset-0 block h-20 w-20 transition duration-300 group-hover:scale-105',
              darkLogo ? 'opacity-100' : 'opacity-0',
            )}
          />
        </a>

        {/* RIGHT */}
        <div className="pointer-events-auto flex items-center gap-3">
          <a
            href={`/${lang}/`}
            onClick={() => setMenuOpen(false)}
            className={cx(
              'flex h-12 w-12 items-center justify-center rounded-xl border bg-black/10 shadow-lg shadow-black/30 transition duration-300 hover:opacity-50',
              menuOpen
                ? 'border-neutral-700/70 text-neutral-700'
                : 'text-white border-white/70',
            )}
            aria-label={t('navbar.homeLabel', 'Home')}
          >
            <House className="h-4.5 w-4.5 drop-shadow-md drop-shadow-black/30" aria-hidden="true" />
          </a>

          <button
            className={cx(
              'flex h-12 w-12 items-center justify-center rounded-xl border bg-black/10 shadow-lg shadow-black/30 transition duration-300 cursor-pointer hover:opacity-50',
              menuOpen
                ? 'bg-neutral-900 text-white border-neutral-900'
                : 'text-white border-white/70',
            )}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={t('navbar.toggleMenu', 'Toggle menu')}
          >
            {menuOpen ? (
              <X className="h-5 w-5 drop-shadow-md drop-shadow-black/30" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5 drop-shadow-md drop-shadow-black/30" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* MOBILE MENU PANEL */}
      <div
        className={cx(
          'fixed inset-x-0 top-0 bottom-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-white/80 backdrop-blur-xl text-neutral-800',
          'transform transition-all duration-300 ease-in-out',
          menuOpen ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0',
        )}
      >
        <div className="flex w-full flex-1 flex-col justify-between">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-1 px-6 pt-24 text-2xl font-bold text-neutral-800">
            <a className="nav-link w-fit py-3" href={navLinks[0].href} onClick={() => setMenuOpen(false)}>
              {navLinks[0].label}
            </a>

            <hr className="border-t border-neutral-200" />

            {/* FOTO label (static, not a link/toggle) */}
            <span className="w-fit select-none py-3 text-neutral-800">
              {t('navbar.photo')}
            </span>

            <div className="ml-2">
              <div className="flex flex-col gap-4 pb-3 pt-1 text-base font-bold">
                {[...fotoLinks].map((f) => (
                  <a
                    key={f.href}
                    href={f.href}
                    onClick={() => setMenuOpen(false)}
                    className="group flex items-center gap-3"
                  >
                    <img src={f.img} alt={f.label} className="h-10 w-10 rounded-lg object-cover" />
                    <span className="nav-link w-fit">
                      {f.label}
                    </span>
                  </a>
                ))}
              </div>
            </div>

            <hr className="border-t border-neutral-200" />

            {navLinks.slice(1).map((l) => (
              <a key={l.href} className="nav-link w-fit py-3" href={l.href} onClick={() => setMenuOpen(false)}>
                {l.label}
              </a>
            ))}
          </div>

          <div className="flex w-full flex-col gap-8 px-6 pb-8">
            {/* FOOTER */}
            <div className="flex flex-col gap-8 pt-8 text-left text-sm font-normal text-neutral-600 sm:flex-row sm:items-end sm:justify-between">
              {/* Contact */}
              <div className="flex flex-col gap-1">
                <span className="font-bold text-neutral-800">{t('footer.contact')}</span>
                <a href={`mailto:${contact.email}`} className="transition-colors hover:text-gold-200">
                  {contact.email}
                </a>
                <span className="mt-2">{t('footer.vat')} {contact.vat}</span>
                <SocialLinks
                  className="mt-2 gap-4"
                  linkClassName="text-neutral-600 hover:text-neutral-800"
                  iconClassName="h-4.5 w-4.5"
                />
              </div>

              {/* Newsletter, socials & language */}
              <div className="flex flex-col items-center gap-5 text-center sm:items-end sm:text-right">
                <span className="font-bold text-neutral-800">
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
                    placeholder={t('footer.newsletterPlaceholder')}
                    className="flex-1 rounded-full border border-neutral-300 bg-white px-4 py-2.5 text-sm text-neutral-800 placeholder:text-neutral-400 focus:border-gold-300 focus:outline-none transition"
                  />
                  <button
                    type="submit"
                    aria-label={t('footer.newsletterButton')}
                    className="shrink-0 flex h-11 w-11 items-center justify-center rounded-full bg-linear-to-r from-gold-100 to-gold-400 text-neutral-800 transition hover:from-gold-500 hover:to-gold-200"
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>

                <LanguageSwitcher variant="light" />
              </div>
            </div>
          </div>
        </div>

        {/* Legal bar */}
        <div className="gold-bg flex flex-col items-center justify-center gap-1 px-6 py-3 text-center text-xs text-white sm:flex-row sm:gap-4">
          <div className="flex items-center gap-3">
            {legalLinks.map((l, i) => (
              <span key={l.href} className="flex items-center gap-3">
                <a href={l.href} onClick={() => setMenuOpen(false)} className="hover:underline">
                  {l.label}
                </a>
                {i < legalLinks.length - 1 && <span className="opacity-50">•</span>}
              </span>
            ))}
          </div>
          <span className="hidden opacity-50 sm:inline">|</span>
          <span>© 2026 Mirco Photo</span>
        </div>
      </div>
    </nav>
  );
}
