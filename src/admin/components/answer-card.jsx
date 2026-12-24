import { useTranslation } from 'react-i18next';
import { BellRing, Clock, UserCheck, UserX } from 'lucide-react';
import { ADMIN_NS } from '../i18n/index.js';
import { GREEN } from '../tones.js';

// When someone answered: "vr 15/01/2027 om 17:30"
const answeredAt = (value, lang) => {
  const date = new Date(value);
  const day = date.toLocaleDateString(lang === 'en' ? 'en-GB' : 'nl-BE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
  const time = date.toLocaleTimeString(lang === 'en' ? 'en-GB' : 'nl-BE', { hour: '2-digit', minute: '2-digit' });
  return { day, time };
};

const ANSWER_LOOKS = {
  accepted: { Icon: UserCheck, className: GREEN },
  pending: { Icon: Clock, className: 'bg-amber-50 text-amber-800 admin-dark:bg-amber-500/10 admin-dark:text-amber-300' },
  declined: { Icon: UserX, className: 'bg-red-50 text-red-700 admin-dark:bg-red-500/10 admin-dark:text-red-300' },
  asked: { Icon: BellRing, className: 'bg-neutral-100 text-neutral-700 admin-dark:bg-white/5 admin-dark:text-neutral-300' },
};

/**
 * Whether the one on the job said yes, no or nothing yet (from what's saved),
 * or what happens on saving when someone new is picked. The
 * line below the title is kept to one: cut off when it doesn't fit. As a
 * `pill` only the title, with that line on hover; of a yes or no answer
 * yet only the name (the colour says the rest, in words on hover and for
 * screen readers).
 */
export default function AnswerCard({ saved, employeeId, employees, me, pill = false, className = '' }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const picked = employees.find((option) => String(option.id) === String(employeeId));
  const same = picked && saved?.employee && picked.id === saved.employee.id;
  const full = (person) => `${person.name} ${person.lastname ?? ''}`.trim();
  let look;
  let title;
  let text;
  if (!employeeId) {
    if (!saved?.declined) return null;
    look = 'declined';
    title = t('commissions.answer.declinedTitle', { name: full(saved.declined) });
    text = t('commissions.answer.declined', answeredAt(saved.declined.at, i18n.language));
  } else if (same && saved.response === 'accepted') {
    look = 'accepted';
    title = t('commissions.answer.acceptedTitle', { name: full(picked) });
    text = saved.respondedAt ? t('commissions.answer.accepted', answeredAt(saved.respondedAt, i18n.language)) : null;
  } else if (same) {
    look = 'pending';
    title = t('commissions.answer.pendingTitle');
    text = t('commissions.answer.pending', { name: full(picked) });
  } else if (picked && picked.id === me) {
    look = 'accepted';
    title = t('commissions.answer.selfTitle');
    text = t('commissions.answer.self');
  } else if (picked) {
    look = 'asked';
    title = t('commissions.answer.askedTitle');
    text = t('commissions.answer.asked');
  } else return null;
  const { Icon } = ANSWER_LOOKS[look];
  if (pill) {
    const named = look === 'accepted' || look === 'pending';
    return (
      <span title={[named && title, text].filter(Boolean).join('. ') || undefined} className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-0.5 text-sm font-medium ${ANSWER_LOOKS[look].className} ${className}`}>
        <Icon className="size-3.5 shrink-0" />
        <span className="min-w-0 truncate">{named ? full(picked) : title}</span>
        {named && <span className="sr-only">: {title}</span>}
      </span>
    );
  }
  return (
    <div role="status" className={`flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-sm ${ANSWER_LOOKS[look].className} ${className}`}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        {text && <p className="w-0 min-w-full truncate text-xs leading-5 opacity-80 sm:text-sm" title={text}>{text}</p>}
      </div>
    </div>
  );
}
