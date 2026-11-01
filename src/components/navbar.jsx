import { useState, useEffect } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';

import LanguageSwitcher from './general/language-switcher.jsx';
import SocialLinks from './general/social-links.jsx';
import { useContact } from '../api/site.js';
import logo from '../assets/logo.png';
import logoDark from '../assets/logo-dark.png';
import nightlifeImg from '../assets/landing/nightlife.jpg';
import eventImg from '../assets/landing/event.jpg';
import weddingImg from '../assets/landing/wedding.jpg';

const cx = (...c) => c.filter(Boolean).join(' ');

// Pages with a white background: these get the grey logo instead of the white one.
const LIGHT_PAGES = ['/about', '/contact', '/foto/event'];

// Menu button (same build as the HS Studio site's): a tile with a 1px
// border - the outer fill shows through around the inner span. Black on the
// nightlife page (its dark look), white on the webapp's login page,
// neutral-900 elsewhere (the color of the dark headings, like the about
// page's title).
const NAV_BUTTON = 'block h-12 w-12 rounded-xl p-px transition duration-300 hover:opacity-80';
const NAV_BUTTON_INNER = 'flex h-full w-full items-center justify-center rounded-[11px]';
// { border: outer fill and shadow, fill: inner fill, icon: icon fill }
// The icons are the gradient on the dark buttons and mid gray (neutral-500)
// on the white one.
const NAV_ICON_GRADIENT = 'url(#nav-gold)';
const NAV_BUTTON_STYLES = {
  black: { border: 'bg-[#3f3f3f] shadow-md shadow-black/25', fill: 'bg-black', icon: NAV_ICON_GRADIENT },
  white: { border: 'bg-neutral-200 shadow-md shadow-black/15', fill: 'bg-white', icon: '#737373' },
  gray: { border: 'bg-neutral-600 shadow-md shadow-black/25', fill: 'bg-neutral-900', icon: NAV_ICON_GRADIENT },
};
// The button's style per page (the end of the path); every other page: gray
const NAV_BUTTON_PAGES = { '/foto/nightlife': 'black', '/login': 'white' };

// Solid nav icons on lucide's 24x24 grid, filled with `fill` (the button
// style's icon color).
const SolidIcon = ({ className, fill, children }) => (
  <svg viewBox="0 0 24 24" fill={fill} className={className} aria-hidden="true">
    {children}
  </svg>
);

const MenuSolid = ({ className, fill }) => (
  <SolidIcon className={className} fill={fill}>
    <rect x="3" y="4.5" width="18" height="3" rx="1.5" />
    <rect x="3" y="10.5" width="18" height="3" rx="1.5" />
    <rect x="3" y="16.5" width="18" height="3" rx="1.5" />
  </SolidIcon>
);

const XSolid = ({ className, fill }) => (
  <SolidIcon className={className} fill={fill}>
    <rect x="2" y="10.5" width="20" height="3" rx="1.5" transform="rotate(45 12 12)" />
    <rect x="2" y="10.5" width="20" height="3" rx="1.5" transform="rotate(-45 12 12)" />
  </SolidIcon>
);

// `hideLogo`: without the logo top left (the webapp's login shows it itself)
export default function Navbar({ hideLogo = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState('');
  const { lang } = useParams();
  const { t } = useTranslation();
  const contact = useContact();
  const { pathname } = useLocation();
  const lightPage = LIGHT_PAGES.some((p) => pathname.replace(/\/$/, '').endsWith(p));
  const buttonPage = Object.keys(NAV_BUTTON_PAGES).find((p) => pathname.replace(/\/$/, '').endsWith(p));
  const pageButtonStyle = NAV_BUTTON_PAGES[buttonPage] ?? 'gray';
  // The white button turns gray while the menu is open
  const buttonStyle = NAV_BUTTON_STYLES[menuOpen && pageButtonStyle === 'white' ? 'gray' : pageButtonStyle];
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
          className={cx('group pointer-events-auto relative inline-block h-20 w-20', hideLogo && 'invisible')}
          aria-hidden={hideLogo || undefined}
          tabIndex={hideLogo ? -1 : undefined}
        >
          <img
            src={logo}
            alt="Mirco Photo"
            className={cx(
              'absolute inset-0 m-auto block h-auto w-20 transition duration-300 group-hover:scale-105',
              darkLogo ? 'opacity-0' : 'opacity-100',
            )}
          />
          <img
            src={logoDark}
            alt="Mirco Photo"
            className={cx(
              'absolute inset-0 m-auto block h-auto w-20 transition duration-300 group-hover:scale-105',
              darkLogo ? 'opacity-100' : 'opacity-0',
            )}
          />
        </a>

        {/* RIGHT */}
        <div className="pointer-events-auto flex items-center gap-3">
          {/* Gradient for the solid icon fills below: the site's "gold"
              palette (gold-100 cyan to gold-400 violet, see index.css),
              swept diagonally over just the area the icons draw in (3-21 of
              the 24x24 grid) so the whole range shows on such a small shape. */}
          <svg aria-hidden="true" className="absolute h-0 w-0">
            <defs>
              <linearGradient id="nav-gold" gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21">
                <stop offset="0%" stopColor="#22C7F0" />
                <stop offset="50%" stopColor="#5A7BF0" />
                <stop offset="100%" stopColor="#7A66EE" />
              </linearGradient>
            </defs>
          </svg>

          <button
            className={`${NAV_BUTTON} ${buttonStyle.border} cursor-pointer`}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={t('navbar.toggleMenu', 'Toggle menu')}
          >
            <span className={`${NAV_BUTTON_INNER} ${buttonStyle.fill}`}>
              {menuOpen ? (
                <XSolid fill={buttonStyle.icon} className="h-7.5 w-7.5 sm:h-8 sm:w-8" />
              ) : (
                <MenuSolid fill={buttonStyle.icon} className="h-7.5 w-7.5 sm:h-8 sm:w-8" />
              )}
            </span>
          </button>
        </div>
      </div>

      {/* MOBILE MENU PANEL */}
      <div
        className={cx(
          'fixed inset-x-0 top-0 bottom-0 z-40 flex flex-col overflow-y-auto overscroll-contain scrollbar-hidden bg-white/80 backdrop-blur-xl text-neutral-800',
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
                    className="shrink-0 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 text-white transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400"
                  >
                    <ArrowRight className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  </button>
                </form>

                <LanguageSwitcher variant="light" placement="top" />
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
