import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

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

  // On the webapp's address the public pages are only there for the page
  // editor's preview (an iframe, same address); opened on their own, they
  // go to the real site
  useEffect(() => {
    if (ADMIN_URL && onAdminHost() && window.self === window.top) {
      window.location.replace(`${SITE_URL}${pathname}${search}${hash}`);
    }
  }, [pathname, search, hash]);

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
      <Navbar />
      <ScrollToTop />
      <Suspense fallback={<div className="min-h-screen" />}>
        <Outlet />
      </Suspense>
      <div className={isHomeRoute ? 'hidden md:block' : ''}>
        <Footer />
      </div>
    </>
  );
}
