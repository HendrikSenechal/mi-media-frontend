// The webapp's appearance: a theme (colours) and a colour mode (light, dark
// or the device's setting). Both are saved per account in the database
// (user.theme, user.colorMode); a copy in the browser lets the login screen
// and the first paint use them before the account has loaded. They're set
// on <html> only while the webapp is open, so the public site never changes.

export const DEFAULT_THEME = 'mimedia';
export const DEFAULT_MODE = 'light';

export const THEMES = [
  {
    id: 'mimedia',
    // Accent colours for the preview in the settings screen
    swatches: ['#22C7F0', '#3E9EF5', '#5A7BF0', '#7A66EE'],
  },
  {
    id: 'hsstudio',
    swatches: ['#ffd140', '#fcc431', '#fbb81f', '#f7ad0e'],
  },
  {
    id: 'red',
    swatches: ['#f87171', '#ef4444', '#dc2626', '#b91c1c'],
  },
  {
    id: 'green',
    swatches: ['#34d399', '#10b981', '#059669', '#047857'],
  },
  {
    id: 'orange',
    swatches: ['#fb923c', '#f97316', '#ea580c', '#c2410c'],
  },
  {
    id: 'purple',
    swatches: ['#c084fc', '#a855f7', '#9333ea', '#7e22ce'],
  },
];

export const MODES = ['light', 'dark', 'system'];

const THEME_KEY = 'adminTheme';
const MODE_KEY = 'adminColorMode';
const THEME_ATTRIBUTE = 'data-admin-theme';
const MODE_ATTRIBUTE = 'data-admin-mode';

const html = () => document.documentElement;

function readStored(key, allowed, fallback) {
  try {
    const stored = localStorage.getItem(key);
    if (allowed.includes(stored)) return stored;
  } catch {
    // storage unavailable: default
  }
  return fallback;
}

function store(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // not remembered, but applied for this visit
  }
}

export const readCachedTheme = () => readStored(THEME_KEY, THEMES.map((t) => t.id), DEFAULT_THEME);
export const readCachedMode = () => readStored(MODE_KEY, MODES, DEFAULT_MODE);

/** Shows the webapp in theme `id` and remembers it for the next visit. */
export function applyTheme(id) {
  const theme = THEMES.some((t) => t.id === id) ? id : DEFAULT_THEME;

  if (theme === DEFAULT_THEME) html().removeAttribute(THEME_ATTRIBUTE);
  else html().setAttribute(THEME_ATTRIBUTE, theme);

  store(THEME_KEY, theme);
}

// "system" follows the device, also when it switches while the webapp is open
const darkQuery = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
let followingSystem = false;

function setDark(dark) {
  if (dark) html().setAttribute(MODE_ATTRIBUTE, 'dark');
  else html().removeAttribute(MODE_ATTRIBUTE);
}

const onSystemChange = (e) => setDark(e.matches);

/** Light, dark or the device's setting; remembered for the next visit. */
export function applyMode(mode) {
  const value = MODES.includes(mode) ? mode : DEFAULT_MODE;

  if (value === 'system') {
    if (!followingSystem) darkQuery?.addEventListener('change', onSystemChange);
    followingSystem = true;
    setDark(Boolean(darkQuery?.matches));
  } else {
    if (followingSystem) darkQuery?.removeEventListener('change', onSystemChange);
    followingSystem = false;
    setDark(value === 'dark');
  }

  store(MODE_KEY, value);
}

/** Back to the site's own look, when leaving the webapp. */
export function clearTheme() {
  html().removeAttribute(THEME_ATTRIBUTE);
  if (followingSystem) darkQuery?.removeEventListener('change', onSystemChange);
  followingSystem = false;
  setDark(false);
}
