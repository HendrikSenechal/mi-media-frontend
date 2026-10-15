import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  // Captured once, at construction, from whatever URL the app happened to
  // mount with — not reset by React's dev-only StrictMode effect
  // double-invoke (mount → cleanup → mount again on first render), unlike a
  // plain "isFirstRender" boolean ref, which that double-invoke defeats
  // (it flips false on the first of the two passes and stays false, so the
  // second pass runs the "real" branch anyway).
  const lastLocationRef = useRef(`${pathname}${hash}`);

  useEffect(() => {
    const location = `${pathname}${hash}`;

    // Skip if this location was already the last one processed — true both
    // on the very first mount (page load/refresh: if the URL happens to
    // carry a leftover hash from an earlier click on a CTA like
    // "#services", we don't want a fresh page load to auto-scroll away
    // from the top) and on StrictMode's synthetic second pass (same
    // location as the first). Only actual in-app navigation to a *new*
    // location should jump to a hash or reset scroll.
    if (location === lastLocationRef.current) {
      return;
    }
    lastLocationRef.current = location;

    // The app scrolls inside SimpleBar's own container, not the window, so
    // the browser's automatic "jump to #id on navigation" behavior doesn't
    // apply here — scroll the target into view ourselves.
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }

    const element = document.querySelector(
      '.simplebar-content-wrapper',
    );

    element?.scrollTo({
      top: 0,
      left: 0,
      behavior: 'auto',
    });
  }, [pathname, hash]);

  return null;
}