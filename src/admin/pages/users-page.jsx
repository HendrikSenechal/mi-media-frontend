import { useEffect, useState } from 'react';
import HomeAddressField from '../components/home-address-field.jsx';
import { ASSIGNMENT_TYPE_ICONS, SKILLS, formatMoney } from '../commissions.js';
import useSWR, { useSWRConfig } from 'swr';
import { Check, KeyRound, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { useAuth } from '../contexts/auth.js';
import ErrorMessage from '../components/error-message.jsx';
import Field from '../components/field.jsx';
import Loader from '../components/loader.jsx';
import UserAvatar from '../components/user-avatar.jsx';
import { ADMIN_NS } from '../i18n/index.js';
import { useUnsavedValues } from '../contexts/unsaved.js';
import { ROLES, canManageUsers, isTeam } from '../roles.js';
import { invalidProps, isEmail, useFieldErrors } from '../validation.js';
import { useConfirm } from '../contexts/confirm.js';
import { dangerClass } from '../buttons.js';
import { ListPager, PageSizeSelect } from '../components/pagination.jsx';
import { usePagedItems } from '../pagination.js';
import Select from '../components/select.jsx';
import { CALENDAR_COLOURS, isGreyish } from '../calendar.js';
import { GREEN } from '../tones.js';

const MIN_PASSWORD = 8;

const inputClass =
  'w-full rounded-lg border border-neutral-300 admin-dark:border-neutral-600 bg-transparent px-3 py-2 outline-none transition focus:border-gold-300 disabled:bg-neutral-100 admin-dark:disabled:bg-neutral-900 aria-invalid:border-red-400 aria-invalid:focus:border-red-500';
const buttonClass =
  'cursor-pointer rounded-full bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-5 py-2 font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400 disabled:cursor-wait disabled:opacity-70';
// The add button, as on the clients' page
const addClass =
  'flex cursor-pointer items-center gap-2 rounded-full border border-transparent bg-linear-to-r from-gold-100 via-gold-200 to-gold-300 px-4 py-1.5 text-sm font-bold text-(color:--admin-on-accent) transition hover:from-gold-200 hover:via-gold-300 hover:to-gold-400';
const secondaryClass =
  'cursor-pointer rounded-full border border-neutral-300 admin-dark:border-neutral-600 px-5 py-2 font-semibold transition hover:bg-neutral-100 admin-dark:hover:bg-white/10';
const actionClass =
  'flex size-8 cursor-pointer items-center justify-center rounded-full text-neutral-500 admin-dark:text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-900 admin-dark:hover:bg-white/10 admin-dark:hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

// What's wrong with an account's details, by field (translation keys)
function userErrors(values, creating) {
  const errors = {};
  if (!values.name.trim()) errors.name = 'users.errors.name';
  if (!values.lastname.trim()) errors.lastname = 'users.errors.lastname';
  if (!values.email.trim()) errors.email = 'users.errors.email';
  else if (!isEmail(values.email)) errors.email = 'users.errors.emailInvalid';
  if (creating && values.password.length < MIN_PASSWORD) errors.password = ['users.errors.passwordLength', { count: MIN_PASSWORD }];
  for (const key of ['hourlyRate', 'kmRate']) {
    const value = values[key];
    if (value !== '' && !(Number(value) >= 0)) errors[key] = 'users.errors.rate';
  }
  return errors;
}

function passwordErrors({ password, repeat }) {
  const errors = {};
  if (password.length < MIN_PASSWORD) errors.password = ['users.errors.passwordLength', { count: MIN_PASSWORD }];
  if (repeat !== password) errors.repeat = 'users.errors.passwordMatch';
  return errors;
}

// Which kinds of work someone does, to tick: one, some or all
function SkillPicker({ value, onChange, disabled = false, title }) {
  const { t } = useTranslation(ADMIN_NS);
  return (
    <div role="group" aria-label={t('users.skills')} title={title} className="flex flex-wrap gap-1.5">
      {SKILLS.map((skill) => {
        const Icon = ASSIGNMENT_TYPE_ICONS[skill];
        const on = value.includes(skill);
        return (
          <button
            key={skill}
            type="button"
            aria-pressed={on}
            disabled={disabled}
            onClick={() => onChange(on ? value.filter((one) => one !== skill) : [...value, skill])}
            className={`flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
              on
                ? 'border-neutral-900 bg-neutral-900 text-white admin-dark:border-white admin-dark:bg-white admin-dark:text-neutral-900'
                : 'border-neutral-200 text-neutral-500 hover:bg-neutral-100 admin-dark:border-neutral-700 admin-dark:text-neutral-400 admin-dark:hover:bg-white/10'
            }`}
          >
            <Icon className="size-3.5" />
            {t(`commissions.assignmentTypes.${skill}`)}
          </button>
        );
      })}
    </div>
  );
}

/**
 * A dialog over the page; closes on Escape or a click outside it (unless
 * it's busy saving).
 */
function Dialog({ title, onClose, busy, onSubmit, children }) {
  const { t } = useTranslation(ADMIN_NS);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, busy]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <form
        onSubmit={onSubmit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-dialog-title"
        className="admin-menu-in flex max-h-full w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="user-dialog-title" className="text-lg font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={t('users.close')}
            className="cursor-pointer rounded-full p-1.5 text-neutral-500 transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
          >
            <X className="size-4" />
          </button>
        </div>
        {children}
      </form>
    </div>
  );
}

// New account, or the details, role and status of an existing one
function UserDialog({ user, self, manager, onClose, onSaved }) {
  const { t } = useTranslation(ADMIN_NS);
  const creating = !user;
  const [values, setValues] = useState({
    name: user?.name ?? '',
    lastname: user?.lastname ?? '',
    email: user?.email ?? '',
    role: user?.role ?? 'EDITOR',
    active: user?.active ?? true,
    password: '',
    home: { address: user?.address ?? null, latitude: user?.latitude ?? null, longitude: user?.longitude ?? null },
    hourlyRate: user?.hourlyRate ?? '',
    kmRate: user?.kmRate ?? '',
    unpaid: user?.unpaid ?? false,
    calendarColour: user?.calendarColour ?? null,
    skills: user?.skills ?? [],
  });
  // A colour of their own: one not in the list; refused when it's greyish
  const custom = Boolean(values.calendarColour) && !CALENDAR_COLOURS.some((colour) => colour.hex === values.calendarColour?.toLowerCase());
  const [greyish, setGreyish] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check, setServerError } = useFieldErrors((v) => userErrors(v, creating), values);
  useUnsavedValues(values);
  const roles = manager ? ROLES.filter((role) => role !== 'ADMINISTRATOR') : ROLES;
  const lockActive = self || (manager && user?.role === 'MANAGER');
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setSaving(true);
    setError(null);
    try {
      const { password, home, hourlyRate, kmRate, ...rest } = values;
      // Where they leave from and what they get: for the route and the fee
      const details = {
        ...rest,
        address: home.address,
        latitude: home.latitude,
        longitude: home.longitude,
        hourlyRate: hourlyRate === '' ? null : Number(hourlyRate),
        kmRate: kmRate === '' ? null : Number(kmRate),
        unpaid: isTeam(rest.role) && rest.unpaid,
        skills: isTeam(rest.role) ? rest.skills : [],
      };
      if (creating) await api.post('users', { arg: { ...details, active: undefined, password } });
      else await api.patch('users', { arg: { id: user.id, ...details } });
      await onSaved();
      onClose();
    } catch (err) {
      if (err?.response?.status === 409) setServerError('email', 'users.errors.emailTaken');
      else setError(err);
      setSaving(false);
    }
  };

  return (
    <Dialog title={t(creating ? 'users.createTitle' : 'users.editTitle')} onClose={onClose} busy={saving} onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="user-name" label={t('settings.account.name')} error={errors.name}>
          <input id="user-name" {...invalidProps('user-name', errors.name)} value={values.name} onChange={set('name')} autoComplete="off" className={inputClass} />
        </Field>
        <Field id="user-lastname" label={t('settings.account.lastname')} error={errors.lastname}>
          <input id="user-lastname" {...invalidProps('user-lastname', errors.lastname)} value={values.lastname} onChange={set('lastname')} autoComplete="off" className={inputClass} />
        </Field>
      </div>
      <Field id="user-email" label={t('settings.account.email')} error={errors.email}>
        <input id="user-email" {...invalidProps('user-email', errors.email)} type="email" value={values.email} onChange={set('email')} autoComplete="off" className={inputClass} />
      </Field>
      <Field id="user-role" label={t('users.role')} hint={self && t('users.selfRole')}>
        <Select id="user-role" value={values.role} onChange={(value) => set('role')({ target: { value } })} disabled={self} options={roles.map((role) => ({ value: role, label: t(`roles.${role}`) }))} />
      </Field>
      {isTeam(values.role) && (
        <div>
          <p className="mb-1.5 text-sm font-semibold">{t('users.skills')}</p>
          <SkillPicker value={values.skills} onChange={(skills) => setValues((v) => ({ ...v, skills }))} disabled={saving} />
        </div>
      )}
      <HomeAddressField id="user-address" value={values.home} onChange={(home) => setValues((v) => ({ ...v, home }))} disabled={saving} />
      {/* Works without pay (the owner, a volunteer): no fee on their jobs, no rates */}
      {isTeam(values.role) && (
        <div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={values.unpaid} onChange={set('unpaid')} className="size-4 accent-gold-300" />
            {t('users.unpaidLabel')}
          </label>
          {values.unpaid && <p className="mt-1 text-xs text-neutral-500 admin-dark:text-neutral-400">{t('users.unpaidHint')}</p>}
        </div>
      )}
      {/* What they get, for the suggested fee of their jobs */}
      {!(isTeam(values.role) && values.unpaid) && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="user-hourly" label={t('users.hourlyRate')} hint={t('users.hourlyRateHint')} error={errors.hourlyRate}>
            <input id="user-hourly" {...invalidProps('user-hourly', errors.hourlyRate)} type="number" min="0" step="0.01" value={values.hourlyRate} onChange={set('hourlyRate')} className={inputClass} />
          </Field>
          <Field id="user-km" label={t('users.kmRate')} hint={t('users.kmRateHint')} error={errors.kmRate}>
            <input id="user-km" {...invalidProps('user-km', errors.kmRate)} type="number" min="0" step="0.01" value={values.kmRate} onChange={set('kmRate')} className={inputClass} />
          </Field>
        </div>
      )}
      {/* Their colour in the calendars; none chosen yet: one given automatically */}
      {isTeam(values.role) && (
        <Field id="user-colour" label={t('users.calendarColour')}>
          <div id="user-colour" role="radiogroup" aria-label={t('users.calendarColour')} className="grid w-full grid-cols-11 gap-2">
            {CALENDAR_COLOURS.map((colour) => {
              const selected = values.calendarColour?.toLowerCase() === colour.hex;
              return (
                <button
                  key={colour.hex}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={t(`users.colours.${colour.name}`)}
                  title={t(`users.colours.${colour.name}`)}
                  onClick={() => setValues((v) => ({ ...v, calendarColour: colour.hex }))}
                  style={{ backgroundColor: colour.hex }}
                  className={`flex aspect-square w-full cursor-pointer items-center justify-center rounded-full text-white transition hover:scale-110 ${selected ? 'ring-2 ring-neutral-900 ring-offset-2 admin-dark:ring-white admin-dark:ring-offset-neutral-800' : ''}`}
                >
                  {selected && <Check className="size-4" strokeWidth={3} />}
                </button>
              );
            })}
            {/* A colour of their own (not a grey) */}
            <label
              title={t('users.colourCustom')}
              style={custom ? { backgroundColor: values.calendarColour } : undefined}
              className={`relative flex aspect-square w-full cursor-pointer items-center justify-center rounded-full transition hover:scale-110 ${custom ? 'text-white ring-2 ring-neutral-900 ring-offset-2 admin-dark:ring-white admin-dark:ring-offset-neutral-800' : 'bg-neutral-200 text-neutral-600 admin-dark:bg-neutral-700 admin-dark:text-neutral-200'}`}
            >
              {custom ? <Check className="size-4" strokeWidth={3} /> : <Plus className="size-4" />}
              <input
                type="color"
                aria-label={t('users.colourCustom')}
                value={values.calendarColour ?? '#039be5'}
                onChange={(e) => {
                  const hex = e.target.value.toLowerCase();
                  setGreyish(isGreyish(hex));
                  if (!isGreyish(hex)) setValues((v) => ({ ...v, calendarColour: hex }));
                }}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
            </label>
          </div>
          {greyish && <p className="mt-1.5 text-xs text-red-600 admin-dark:text-red-400">{t('users.colourTooGrey')}</p>}
        </Field>
      )}
      {creating ? (
        <Field id="user-password" label={t('users.password')} hint={t('users.passwordHint', { count: MIN_PASSWORD })} error={errors.password}>
          <input id="user-password" {...invalidProps('user-password', errors.password)} type="password" value={values.password} onChange={set('password')} autoComplete="new-password" className={inputClass} />
        </Field>
      ) : (
        <div>
          <label className={`flex items-center gap-2 text-sm ${lockActive ? 'opacity-60' : 'cursor-pointer'}`}>
            <input type="checkbox" checked={values.active} onChange={set('active')} disabled={lockActive} className="size-4 accent-gold-300" />
            {t('users.activeLabel')}
          </label>
          {!self && lockActive && <p className="mt-1 text-xs text-neutral-500 admin-dark:text-neutral-400">{t('users.managerActive')}</p>}
        </div>
      )}

      {error && <ErrorMessage error={error} />}
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onClose} disabled={saving} className={secondaryClass}>{t('users.cancel')}</button>
        <button type="submit" disabled={saving} className={buttonClass}>
          {saving ? t('settings.saving') : t(creating ? 'users.create' : 'users.save')}
        </button>
      </div>
    </Dialog>
  );
}

// A new password for another account
function PasswordDialog({ user, onClose }) {
  const { t } = useTranslation(ADMIN_NS);
  const [values, setValues] = useState({ password: '', repeat: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { errors, check } = useFieldErrors(passwordErrors, values);
  useUnsavedValues(values);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!check()) return;
    setSaving(true);
    setError(null);
    try {
      await api.put(`users/${user.id}/password`, { arg: { newPassword: values.password } });
      onClose();
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  return (
    <Dialog title={t('users.passwordTitle', { name: `${user.name} ${user.lastname}` })} onClose={onClose} busy={saving} onSubmit={submit}>
      <Field id="new-password" label={t('users.newPassword')} hint={t('users.passwordHint', { count: MIN_PASSWORD })} error={errors.password}>
        <input id="new-password" {...invalidProps('new-password', errors.password)} type="password" value={values.password} onChange={set('password')} autoComplete="new-password" className={inputClass} />
      </Field>
      <Field id="repeat-password" label={t('users.repeatPassword')} error={errors.repeat}>
        <input id="repeat-password" {...invalidProps('repeat-password', errors.repeat)} type="password" value={values.repeat} onChange={set('repeat')} autoComplete="new-password" className={inputClass} />
      </Field>
      {error && <ErrorMessage error={error} />}
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onClose} disabled={saving} className={secondaryClass}>{t('users.cancel')}</button>
        <button type="submit" disabled={saving} className={buttonClass}>{saving ? t('settings.saving') : t('users.setPassword')}</button>
      </div>
    </Dialog>
  );
}

/**
 * Users: every account of the webapp, for administrators and managers. Add
 * an account, change its details, role or status (an inactive account can't
 * sign in), set its password, or delete it. Your own account can't be
 * deactivated, demoted or deleted here, and the backend keeps at least one
 * active administrator. Managers can't change administrators, make anyone
 * an administrator, or delete or deactivate other managers (the backend
 * checks the same).
 */
export default function UsersPage() {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const confirm = useConfirm();
  const { user: me } = useAuth();
  const manager = me?.role === 'MANAGER';
  const isAdmin = canManageUsers(me?.role);
  const { mutate: mutateKey } = useSWRConfig();
  // Only administrators and managers can see the accounts
  const { data: users, error, mutate } = useSWR(isAdmin ? 'users' : null, api.getAll);
  // { type: 'create' | 'edit' | 'password', user }
  const [dialog, setDialog] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const { items: pageUsers, setPageSize, fitting, fitRef, ...pager } = usePagedItems(users);

  const remove = async (user) => {
    if (!(await confirm({ message: t('users.deleteConfirm', { name: `${user.name} ${user.lastname}` }), confirmLabel: t('common.delete') }))) return;
    setDeleting(user.id);
    setActionError(null);
    try {
      await api.deleteById('users', { arg: user.id });
      await mutate();
    } catch (err) {
      setActionError(err);
    } finally {
      setDeleting(null);
    }
  };

  // After a change to your own account, the top bar shows it too
  const saved = async (user) => {
    await mutate();
    if (user?.id === me?.id) await mutateKey('users/me');
    // The ranking and the suggestions follow what they can do
    await mutateKey((key) => typeof key === 'string' && (key === 'users/ranking' || key.startsWith('commissions')));
  };

  // Ticked in the list itself: saved straight away
  const saveSkills = async (user, skills) => {
    setActionError(null);
    try {
      await mutate(
        async (list) => {
          await api.patch('users', { arg: { id: user.id, skills } });
          return list.map((one) => (one.id === user.id ? { ...one, skills } : one));
        },
        { optimisticData: (list) => list.map((one) => (one.id === user.id ? { ...one, skills } : one)), rollbackOnError: true, revalidate: false },
      );
      await saved(user);
    } catch (err) {
      setActionError(err);
    }
  };

  if (me && !isAdmin) {
    return (
      <div className="p-4">
        <div className="flex min-h-18 flex-col justify-center rounded-card bg-white admin-dark:bg-neutral-800 px-6 py-3 shadow-sm">
          <h1 className="text-2xl font-bold">{t('users.title')}</h1>
          <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('users.adminOnly')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      {/* Like the clients' first card: the title, and the button beside it */}
      <section className="flex min-h-18 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-card bg-white admin-dark:bg-neutral-800 px-6 py-3 shadow-sm">
        <h1 className="text-2xl font-bold">{t('users.title')}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <PageSizeSelect pageSize={pager.pageSize} setPageSize={setPageSize} fitting={fitting} />
          <button type="button" onClick={() => setDialog({ type: 'create' })} className={addClass}>
            <Plus className="size-4" />
            {t('users.add')}
          </button>
        </div>
      </section>

      <ErrorMessage error={error || actionError} />

      {!users && !error ? (
        <Loader />
      ) : (
        <div className="flex flex-col gap-2 rounded-card bg-white admin-dark:bg-neutral-800 p-2 shadow-sm">
          <ul ref={fitRef} className="flex flex-col gap-2">
            {pageUsers.map((user) => {
              const self = user.id === me?.id;
              // What a manager can't do to this account
              const lockedAdmin = manager && user.role === 'ADMINISTRATOR';
              const noDelete = manager && (user.role === 'ADMINISTRATOR' || user.role === 'MANAGER');
              return (
                <li key={user.id} className="flex flex-wrap items-center gap-4 rounded-item p-4 transition hover:bg-neutral-50 admin-dark:hover:bg-white/5">
                  <UserAvatar user={user} className={`size-11 text-sm ${user.active ? '' : 'opacity-50 grayscale'}`} />
                  <div className="min-w-48 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <span className="truncate">{user.name} {user.lastname}</span>
                      {self && <span className="rounded-full bg-neutral-100 admin-dark:bg-white/10 px-2 py-0.5 text-[11px] font-medium">{t('users.you')}</span>}
                    </p>
                    <p className="truncate text-sm text-neutral-500 admin-dark:text-neutral-400">{user.email}</p>
                    {(user.address || user.unpaid || user.hourlyRate !== null || user.kmRate !== null) && (
                      <p className="truncate text-xs text-neutral-500 admin-dark:text-neutral-400">
                        {[
                          user.address,
                          user.unpaid && t('users.unpaid'),
                          !user.unpaid && user.hourlyRate !== null && t('users.perHour', { amount: formatMoney(user.hourlyRate, i18n.language) }),
                          !user.unpaid && user.kmRate !== null && t('users.perKm', { amount: formatMoney(user.kmRate, i18n.language) }),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                  {isTeam(user.role) && <SkillPicker value={user.skills} onChange={(skills) => saveSkills(user, skills)} disabled={lockedAdmin} title={lockedAdmin ? t('users.managerAdmin') : undefined} />}
                  <span className="rounded-full bg-neutral-100 admin-dark:bg-white/10 px-2.5 py-1 text-xs font-semibold">{t(`roles.${user.role}`, { defaultValue: user.role })}</span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      user.active
                        ? GREEN
                        : 'bg-neutral-100 text-neutral-500 admin-dark:bg-white/10 admin-dark:text-neutral-400'
                    }`}
                  >
                    {t(user.active ? 'users.active' : 'users.inactive')}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setDialog({ type: 'edit', user })}
                      disabled={lockedAdmin}
                      aria-label={t('users.edit')}
                      title={t(lockedAdmin ? 'users.managerAdmin' : 'users.edit')}
                      className={actionClass}
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDialog({ type: 'password', user })}
                      disabled={lockedAdmin}
                      aria-label={t('users.passwordAction')}
                      title={t(lockedAdmin ? 'users.managerAdmin' : 'users.passwordAction')}
                      className={actionClass}
                    >
                      <KeyRound className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(user)}
                      disabled={self || noDelete || deleting === user.id}
                      aria-label={t('users.delete')}
                      title={t(self ? 'users.selfDelete' : noDelete ? 'users.managerDelete' : 'users.delete')}
                      className={`${actionClass} ${dangerClass} disabled:text-neutral-400!`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <ListPager {...pager} className="px-1 pt-3 pb-1" />
        </div>
      )}

      {(dialog?.type === 'create' || dialog?.type === 'edit') && (
        <UserDialog user={dialog.user} self={dialog.user?.id === me?.id} manager={manager} onClose={() => setDialog(null)} onSaved={() => saved(dialog.user)} />
      )}
      {dialog?.type === 'password' && <PasswordDialog user={dialog.user} onClose={() => setDialog(null)} />}
    </div>
  );
}
