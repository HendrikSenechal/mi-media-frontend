import { useCallback, useEffect } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';

// The admin pages visited in this tab, by their place in the browser's
// history (the router numbers them): where a screen was opened from. Kept
// for a reload.
const STORAGE_KEY = 'admin.trail';

function readTrail() {
  try {
    const trail = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    return Array.isArray(trail) ? trail : [];
  } catch {
    return [];
  }
}

const place = () => window.history.state?.idx ?? 0;

/** Notes every page that's shown; once, in the layout. */
export function useTrail() {
  const { pathname, search } = useLocation();
  const type = useNavigationType();
  useEffect(() => {
    const trail = readTrail();
    // A new page: what was ahead in the history is gone
    if (type === 'PUSH') trail.length = Math.min(trail.length, place());
    trail[place()] = pathname + search;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trail));
    } catch {
      // Not remembered: back to the lists then
    }
  }, [pathname, search, type]);
}

const COMMISSION = /^\/[^/]+\/commissies\/(\d+|nieuw)(?=[/?]|$)/;

/**
 * The page a commission's screens (detail, edit, its jobs) were opened from:
 * { path, steps } with how far back it is; null when unknown or elsewhere.
 */
export function commissionOrigin(pathname) {
  const own = COMMISSION.exec(pathname)?.[0];
  if (!own) return null;
  const trail = readTrail();
  for (let i = place() - 1; i >= 0 && trail[i]; i -= 1) {
    const screen = COMMISSION.exec(trail[i])?.[0];
    // Made just now: "nieuw" is no page to go back to
    if (screen !== own && !screen?.endsWith('/nieuw')) return { path: trail[i], steps: i - place() };
  }
  return null;
}

/**
 * Leaving an edit screen without adding to the history, so back still goes
 * to where you came from. `backLink(path)`: a link's props, to the page
 * before (`path` when unknown). `finish(path)`: to `path`, back to it when it's the page before.
 * `toOrigin(path)`: out of the commission, to where it was opened from.
 */
export function useLeave() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const backLink = (path) => ({
    to: path,
    onClick: (e) => {
      // Opened in a new tab: a normal link
      if (e.ctrlKey || e.metaKey || e.shiftKey || !readTrail()[place() - 1]) return;
      e.preventDefault();
      navigate(-1);
    },
  });
  const finish = useCallback(
    (path) => (readTrail()[place() - 1]?.split('?')[0] === path ? navigate(-1) : navigate(path, { replace: true })),
    [navigate],
  );
  const toOrigin = useCallback(
    (path) => {
      const origin = commissionOrigin(pathname);
      return origin ? navigate(origin.steps) : navigate(path, { replace: true });
    },
    [navigate, pathname],
  );
  return { backLink, finish, toOrigin };
}
