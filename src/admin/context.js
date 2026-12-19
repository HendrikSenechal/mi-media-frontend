// The social media context (Marketing > Context): what the AI agents found,
// the fixed calendar and the team's own items. Mirrors the backend's lists.
export const AGENT_SOURCES = ['news', 'events', 'platforms'];
// The page's tabs, in order: the agents, the calendar, your own items
export const TABS = [...AGENT_SOURCES, 'calendar', 'manual'];
export const NICHES = ['event', 'corporate', 'nightlife', 'wedding', 'general'];

// From here on a find goes into the planning (the backend's USEFUL)
export const USEFUL = 40;
export const RELEVANCE_FILTERS = [0, USEFUL, 70];

/** How a relevance (0-100) looks: its band's colours. */
export function relevanceClass(relevance) {
  if (relevance >= 80) return 'bg-emerald-100 text-emerald-800 admin-dark:bg-emerald-500/20 admin-dark:text-emerald-300';
  if (relevance >= 50) return 'bg-amber-100 text-amber-800 admin-dark:bg-amber-500/20 admin-dark:text-amber-300';
  if (relevance >= USEFUL) return 'bg-neutral-200 text-neutral-700 admin-dark:bg-white/15 admin-dark:text-neutral-200';
  return 'bg-neutral-100 text-neutral-400 admin-dark:bg-white/5 admin-dark:text-neutral-500';
}

/** The relevance band's name (for its label). */
export const relevanceBand = (relevance) => (relevance >= 80 ? 'high' : relevance >= 50 ? 'useful' : relevance >= USEFUL ? 'background' : 'low');

// Any of the context's SWR keys, to refresh them all after a change
export const isContextKey = (key) => typeof key === 'string' && key.startsWith('context/');
