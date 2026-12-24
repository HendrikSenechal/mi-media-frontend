import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import ErrorMessage from '../components/error-message.jsx';
import Loader from '../components/loader.jsx';
import UserAvatar from '../components/user-avatar.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { ASSIGNMENT_TYPE_ICONS, SKILLS } from '../commissions.js';
import { isTeam } from '../roles.js';

const muted = 'text-neutral-500 admin-dark:text-neutral-400';
const moveClass =
  'flex size-8 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-default disabled:opacity-25 disabled:hover:bg-transparent admin-dark:text-neutral-400 admin-dark:hover:bg-white/10 admin-dark:hover:text-white';

// The list with the item at `from` moved to `to`
const moved = (list, from, to) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/** Everyone who does one kind of work, to drag (or move with the arrows) into order. */
function RankList({ type, ids, users, onSave }) {
  const { t } = useTranslation(ADMIN_NS);
  // While dragging: the order as it would be, and who is being dragged
  const [drag, setDrag] = useState(null);
  const order = drag?.order ?? ids;
  const people = order.map((id) => users.find((user) => user.id === id)).filter((user) => user && isTeam(user.role));

  if (!people.length) return <p className={`p-4 text-sm ${muted}`}>{t('ranking.empty', { type: t(`commissions.assignmentTypes.${type}`) })}</p>;

  const shift = (user, by) => onSave(moved(people.map((p) => p.id), people.indexOf(user), people.indexOf(user) + by));

  return (
    <ol className="flex flex-col gap-1">
      {people.map((user, i) => {
        const name = `${user.name} ${user.lastname}`;
        return (
          <li
            key={user.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', name);
              setDrag({ id: user.id, order: people.map((p) => p.id) });
            }}
            onDragEnter={() => drag && drag.id !== user.id && setDrag({ ...drag, order: moved(drag.order, drag.order.indexOf(drag.id), drag.order.indexOf(user.id)) })}
            onDragOver={(e) => {
              if (!drag) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
            }}
            onDrop={(e) => {
              if (!drag) return;
              e.preventDefault();
              if (drag.order.join() !== ids.join()) onSave(drag.order);
            }}
            // Also when let go outside the list: back to how it was
            onDragEnd={() => setDrag(null)}
            className={`flex cursor-grab items-center gap-3 rounded-item p-3 transition-colors active:cursor-grabbing ${drag?.id === user.id ? 'bg-gold-300/15' : 'hover:bg-neutral-50 admin-dark:hover:bg-white/5'}`}
          >
            <GripVertical className="size-4 shrink-0 text-neutral-400" aria-hidden="true" />
            <span className={`w-6 shrink-0 text-center text-lg font-bold tabular-nums ${i === 0 ? '' : muted}`}>{i + 1}</span>
            <UserAvatar user={user} className={`size-10 text-sm ${user.active ? '' : 'opacity-50 grayscale'}`} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{name}</p>
              <p className={`truncate text-xs ${muted}`}>{user.active ? t(`roles.${user.role}`) : t('ranking.inactive')}</p>
            </div>
            <div className="flex">
              <button type="button" onClick={() => shift(user, -1)} disabled={i === 0} aria-label={t('ranking.up', { name })} title={t('ranking.up', { name })} className={moveClass}>
                <ArrowUp className="size-4" />
              </button>
              <button type="button" onClick={() => shift(user, 1)} disabled={i === people.length - 1} aria-label={t('ranking.down', { name })} title={t('ranking.down', { name })} className={moveClass}>
                <ArrowDown className="size-4" />
              </button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Who is asked first, per kind of work: the order of the list is the rank.
 * Who can do what is ticked on the accounts' page.
 */
export default function UserRankingPage() {
  const { t } = useTranslation(ADMIN_NS);
  const { mutate } = useSWRConfig();
  const [params, setParams] = useSearchParams();
  const type = SKILLS.includes(params.get('soort')) ? params.get('soort') : SKILLS[0];
  const { data: users, error } = useSWR('users', api.getAll);
  const { data: ranking, error: rankingError, mutate: mutateRanking } = useSWR('users/ranking', api.getById);
  const [saveError, setSaveError] = useState(null);

  // Shown in its new order at once; back to the old one when saving fails
  const save = async (userIds) => {
    setSaveError(null);
    try {
      await mutateRanking(() => api.put(`users/ranking/${type}`, { arg: { userIds } }), { optimisticData: { ...ranking, [type]: userIds }, rollbackOnError: true, revalidate: false });
      // The suggestions follow the rank
      await mutate((key) => typeof key === 'string' && key.startsWith('commissions'));
    } catch (err) {
      setSaveError(err);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <section className="flex min-h-18 flex-col justify-center rounded-card bg-white px-6 py-3 shadow-sm admin-dark:bg-neutral-800">
        <h1 className="text-2xl font-bold">{t('ranking.title')}</h1>
        <p className={`text-sm ${muted}`}>{t('ranking.subtitle')}</p>
      </section>

      <ErrorMessage error={error || rankingError || saveError} />

      <section className="flex flex-col gap-3 rounded-card bg-white p-4 shadow-sm admin-dark:bg-neutral-800">
        <div className="flex gap-1 border-b border-neutral-200 px-2 admin-dark:border-neutral-700" role="tablist" aria-label={t('ranking.title')}>
          {SKILLS.map((value) => {
            const Icon = ASSIGNMENT_TYPE_ICONS[value];
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={type === value}
                onClick={() => setParams(value === SKILLS[0] ? {} : { soort: value }, { replace: true })}
                className={`-mb-px flex cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold transition ${
                  type === value ? 'border-neutral-900 text-neutral-900 admin-dark:border-white admin-dark:text-white' : `border-transparent ${muted} hover:text-neutral-900 admin-dark:hover:text-white`
                }`}
              >
                <Icon className="size-4" />
                {t(`commissions.assignmentTypes.${value}`)}
              </button>
            );
          })}
        </div>
        {users && ranking ? <RankList key={type} type={type} ids={ranking[type]} users={users} onSave={save} /> : !error && !rankingError && <Loader />}
      </section>
    </div>
  );
}
