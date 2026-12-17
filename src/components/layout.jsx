import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import Navbar from './navbar.jsx';
import { ADMIN_URL, onAdminHost } from '../lib/admin-url.js';
import { SITE_URL } from '../seo/site-info.js';
import Footer from './footer.jsx';
import ScrollToTop from './scroll-to-top.jsx';

// Only AOS's CSS is used (the [data-aos]/.aos-animate transition rules).
// AOS's own JS engine tracks reveal state via window.scrollY, which never
// changes in this app (content scrolls inside the SimpleBar container, not
// the window) - so it's replaced with a small IntersectionObserver that
// toggles the same "aos-animate" class AOS's CSS reacts to.
export default function Layout() {
  const { pathname, search, hash } = useLocation();
  const { t } = useTranslation();

  // On the webapp's address the public pages are only there for the page
  // editor's preview (an iframe, same address); opened on their own, they
  // go to the real site
  useEffect(() => {
    if (ADMIN_URL && onAdminHost() && window.self === window.top) {
      window.location.replace(`${SITE_URL}${pathname}${search}${hash}`);
    }
  }, [pathname, search, hash]);

  // Marks the public site, so its keyboard focus ring (index.css) never
  // reaches the webapp, which is a separate route tree without this layout.
  useEffect(() => {
    document.body.classList.add('public-site');
    return () => document.body.classList.remove('public-site');
  }, []);

  useEffect(() => {
    document.body.setAttribute('data-aos-easing', 'ease-out-cubic');
    document.body.setAttribute('data-aos-duration', '700');

    const root = document.querySelector('.simplebar-content-wrapper') ?? null;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('aos-animate');
            io.unobserve(entry.target);
          }
        });
      },
      { root, rootMargin: '0px 0px -120px 0px', threshold: 0.1 },
    );

    const observeAll = (node) => {
      if (node.nodeType !== 1) return;
      if (node.matches?.('[data-aos]')) io.observe(node);
      node.querySelectorAll?.('[data-aos]').forEach((el) => io.observe(el));
    };

    observeAll(document.body);

    const mo = new MutationObserver((mutations) => {
      mutations.forEach((m) => m.addedNodes.forEach(observeAll));
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  // The home page folds the footer into its own mobile reel as a final
  // snap-slide (see landing.jsx) instead of it sitting here as
  // ordinary page content, so it must not also render here on mobile - only
  // on desktop, where the reel doesn't apply and home still needs its footer.
  const isHomeRoute = /^\/[a-zA-Z]{2}\/?$/.test(pathname);

  return (
    <>
      {/* First thing a keyboard reaches: straight past the menu to the page */}
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-full focus:bg-gold-300 focus:px-5 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white"
      >
        {t('navbar.skipToContent', 'Skip to content')}
      </a>
      <Navbar />
      <ScrollToTop />
      {/* Clips sideways: whatever still waits to slide in from the side
          (data-aos="fade-left" and the like) sits past the screen's edge
          until it's scrolled to, which would otherwise make the page
          scroll sideways on a phone. `clip`, not `hidden`, so it doesn't
          become a scroll container (sticky columns keep working). */}
      <div id="content" tabIndex={-1} className="overflow-x-clip outline-none">
        <Suspense fallback={<div className="min-h-screen" />}>
          <Outlet />
        </Suspense>
      </div>
      <div className={isHomeRoute ? 'hidden md:block' : ''}>
        <Footer />
      </div>
    </>
  );
}
