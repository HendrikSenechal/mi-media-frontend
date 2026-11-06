import { useCallback } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import * as api from './api/index.js';
import { useAuth } from './contexts/auth.js';
import { formatDay, formatTime } from './commissions.js';

// Meldingen: what happened that's for you (a job you're asked to do, an
// employee's answer...), kept by the backend and checked every minute. The
// same notifications come as push messages (push.js) or emails.

export const NOTIFICATION_TYPES = ['assigned', 'unassigned', 'accepted', 'declined'];

// Clients don't get any
const TEAM = ['ADMINISTRATOR', 'MANAGER', 'EDITOR', 'EMPLOYEE'];

/** { items (newest first, each with `read`), unread }; nothing for clients. */
export function useNotifications() {
  const { user } = useAuth();
  const { data } = useSWR(TEAM.includes(user?.role) ? 'notifications' : null, api.getById, { refreshInterval: 60_000 });
  return data ?? { items: [], unread: 0 };
}

/** Marking one read, or all of them; the list follows. */
export function useMarkRead() {
  const { mutate } = useSWRConfig();
  return useCallback(
    async (id) => {
      await api.post(id ? `notifications/${id}/read` : 'notifications/read', { arg: {} });
      await mutate('notifications');
    },
    [mutate],
  );
}

/** The screen it opens: the job for its employee, else the commission. */
export function notificationPath(item) {
  if ((item.type === 'assigned' || item.type === 'unassigned') && item.assignmentId) return `/opdrachten/${item.assignmentId}`;
  return item.commissionId ? `/commissies/${item.commissionId}` : '/meldingen';
}

/** What's in it for the texts: "Fotografie · Huwelijk Lotte, za 12 jun, 14:00" and who. */
export function notificationValues(item, lang) {
  const { assignmentTitle, commissionTitle, startAt, actorName } = item.data ?? {};
  const what = [assignmentTitle, commissionTitle].filter(Boolean).join(' · ');
  const when = startAt ? `${formatDay(startAt, lang)}, ${formatTime(startAt, lang)}` : '';
  return { job: [what, when].filter(Boolean).join(', '), name: actorName ?? '' };
}

/** When it came: the server sends it in UTC ("2026-11-06T14:05:00Z"). */
export const createdAt = (item) => new Date(item.createdAt);

const MINUTE = 60 * 1000;

/** "12 minuten geleden", "gisteren", "3 dagen geleden" */
export function formatAgo(date, lang) {
  const format = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  const minutes = Math.round((date.getTime() - Date.now()) / MINUTE);
  if (Math.abs(minutes) < 60) return format.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return format.format(hours, 'hour');
  return format.format(Math.round(hours / 24), 'day');
}
