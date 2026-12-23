import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, ChevronDown, Languages, LogOut, Menu, Moon, Settings, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import * as api from '../api/index.js';
import { useAuth } from '../contexts/auth.js';
import { useConfirmLeave } from '../contexts/unsaved.js';
import { ADMIN_NS } from '../i18n/index.js';
import AdminLanguageSwitch from './admin-language-switch.jsx';
import UserAvatar from './user-avatar.jsx';
import { useAdminPath } from '../paths.js';
import { canEditSite, isAdministrator } from '../roles.js';
import FiscalYearPicker from './fiscal-year-picker.jsx';
import { barButtonClass } from '../buttons.js';
import { useNotifications } from '../notifications.js';
import { commissionOrigin } from '../trail.js';
import { applyMode, readCachedMode } from '../theme.js';

// Breadcrumb labels for the admin's URL segments
const PATH_LABEL_KEYS = {
  dashboard: 'nav.dashboard',
  paginas: 'nav.pages',
  lijst: 'nav.list',
  baco: 'nav.baco',
  aanvragen: 'nav.requests',
  klanten: 'nav.clients',
  commissies: 'nav.commissions',
  'sociale-media': 'nav.social',
  context: 'nav.context',
  referenties: 'nav.references',
  boekjaren: 'fiscal.pageTitle',
  opdrachten: 'commissions.assignments',
  kalender: 'commissions.calendar',
  nieuw: 'clients.newTitle',
  bewerken: 'clients.edit',
  gebruikers: 'nav.users',
  instellingen: 'nav.settings',
  account: 'nav.account',
  meldingen: 'nav.notifications',
  opvolging: 'nav.followUp',
  vergoedingen: 'nav.fees',
  'dubbele-boekingen': 'doubleBookings.title',
  leveringen: 'deliveries.title',
  facturen: 'overdueInvoices.title',
};

export default function Topbar({ onOpenMenu }) {
  const { user, logout } = useAuth();
  const confirmLeave = useConfirmLeave();
  const unreadNotifications = useNotifications().unread;
  const { t } = useTranslation(ADMIN_NS);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const adminPath = useAdminPath();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const { mutate } = useSWRConfig();
  const mode = user?.colorMode ?? readCachedMode();
  // "Systeem" shows as whatever the device is in now
  const dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  // Light or dark straight away, saved with the account (like on /account);
  // back to the previous mode when saving fails
  const toggleDark = async () => {
    const next = dark ? 'light' : 'dark';
    applyMode(next);
    try {
      const updated = await api.patch('users', { arg: { id: 'me/settings', colorMode: next } });
      await mutate('users/me', updated, { revalidate: false });
    } catch {
      applyMode(mode);
    }
  };

  // The first URL segment is the language (/nl/paginas): not a breadcrumb
  const [lang, ...pathParts] = pathname.split('/').filter(Boolean);
  // A commission opened from elsewhere (the calendar, the fees...): that page
  // comes before it, instead of the list
  const origin = commissionOrigin(pathname);
  const originParts = origin?.path.split('?')[0].split('/').filter(Boolean).slice(1) ?? [];
  const parents = origin ? originParts : pathParts;
  // /klanten/<id>: the client's name (already loaded by its screen)
  const clientId = parents[0] === 'klanten' && /^\d+$/.test(parents[1] ?? '') ? parents[1] : null;
  const { data: client } = useSWR(clientId ? `clients/${clientId}` : null, api.getById);
  // /aanvragen/<id>: the sender's name
  const requestId = parents[0] === 'aanvragen' && /^\d+$/.test(parents[1] ?? '') ? parents[1] : null;
  const { data: request } = useSWR(requestId ? `requests/${requestId}` : null, api.getById);
  // /opdrachten/<id>: your job's title
  const myJobId = parents[0] === 'opdrachten' && /^\d+$/.test(parents[1] ?? '') ? parents[1] : null;
  const { data: myJob } = useSWR(myJobId ? `my-assignments/${myJobId}` : null, api.getById);
  // /commissies/<id>: its title
  const commissionId = pathParts[0] === 'commissies' && /^\d+$/.test(pathParts[1] ?? '') ? pathParts[1] : null;
  const { data: commission } = useSWR(commissionId ? `commissions/${commissionId}` : null, api.getById);
  // Opened from another commission (a double booking): that one's title
  const originCommissionId = originParts[0] === 'commissies' && /^\d+$/.test(originParts[1] ?? '') ? originParts[1] : null;
  const { data: originCommission } = useSWR(originCommissionId ? `commissions/${originCommissionId}` : null, api.getById);
  const label = (part, index, parts) => {
    if (parts[0] === 'commissies' && index === 1 && /^\d+$/.test(part)) return (parts === pathParts ? commission : originCommission)?.title ?? '…';
    if (part === 'opdrachten' && index === 0) return t('myJobs.title');
    if (part === myJobId && index === 1) return myJob?.title ?? '…';
    // /commissies/<id>/opdrachten/<id>: that assignment's title
    if (index > 1 && parts[index - 1] === 'opdrachten' && /^\d+$/.test(part)) {
      return (parts === pathParts ? commission : originCommission)?.assignments.find((a) => String(a.id) === part)?.title ?? '…';
    }
    if (part === clientId && index === 1) return client?.name ?? '…';
    if (part === requestId && index === 1) return request ? [request.firstName, request.surname].filter(Boolean).join(' ') : '…';
    // "nieuw" names what's being made: a client, a commission or an assignment
    if (part === 'nieuw' && parts[index - 1] === 'commissies') return t('commissions.newTitle');
    if (part === 'nieuw' && parts[index - 1] === 'opdrachten') return t('commissions.newAssignment');
    if (PATH_LABEL_KEYS[part]) return t(PATH_LABEL_KEYS[part]);
    // /paginas/<page>: the website page's own name
    if (parts[index - 1] === 'paginas') return t(`pages.pageNames.${part}`, { defaultValue: part });
    return part.charAt(0).toUpperCase() + part.slice(1);
  };
  const crumbs = (parts) => parts.map((part, index) => ({
    label: label(part, index, parts),
    // A commission's "opdrachten" has no page of its own: they're listed on it
    path: `/${[lang, ...parts.slice(0, part === 'opdrachten' && index > 0 ? index : index + 1)].join('/')}`,
  }));
  const breadcrumbItems = origin
    ? [
      // The page itself: back to it as it was (its tab, its month)
      ...crumbs(originParts).map((item, index) => (index === originParts.length - 1 ? { ...item, path: origin.path, steps: origin.steps } : item)),
      ...crumbs(pathParts).slice(1),
    ]
    : crumbs(pathParts);
  // Goes back in the history, unless it's opened in a new tab
  const goBack = (e, steps) => {
    if (!steps || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    navigate(steps);
  };

  // The browser tab names the screen: Snap - Dashboard
  const pageLabel = breadcrumbItems.at(-1)?.label;
  useEffect(() => {
    document.title = pageLabel ? `${t('title')} - ${pageLabel}` : t('title');
  }, [t, pageLabel]);

  // Close the profile menu on a click outside it or with Escape
  useEffect(() => {
    if (!menuOpen) return;

    const onClick = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    if (!(await confirmLeave())) return;
    logout();
    navigate(`/${lang}/login`, { replace: true });
  };

  const fullName = user ? `${user.name} ${user.lastname}` : '—';
  const roleLabel = user?.role ? t(`roles.${user.role}`, { defaultValue: user.role }) : '—';

  return (
    <header className="relative z-30 flex shrink-0 items-center justify-between border-b border-neutral-200 admin-dark:border-neutral-700 bg-white admin-dark:bg-neutral-800 h-14 px-4 shadow-sm md:px-6">
      <div className="flex items-center gap-3 text-base font-semibold">
        {/* Small screens: the sidebar is hidden, this opens the mobile menu */}
        <button
          type="button"
          onClick={onOpenMenu}
          title={t('nav.openMenu')}
          aria-label={t('nav.openMenu')}
          className={`${barButtonClass} w-10.5 md:hidden`}
        >
          <Menu className="size-4" />
        </button>

        <button
          type="button"
          onClick={() => navigate(-1)}
          title={t('common.back')}
          className={`${barButtonClass} w-10.5`}
        >
          <ArrowLeft className="size-5" />
        </button>

        {breadcrumbItems.map((item, index) => {
          const isLast = index === breadcrumbItems.length - 1;

          return (
            // Breadcrumbs only from tablet width up
            <span key={`${index}-${item.path}`} className="hidden items-center gap-2 md:flex">
              {isLast
                ? <span>{item.label}</span>
                : <Link to={item.path} onClick={(e) => goBack(e, item.steps)} className="text-neutral-500 admin-dark:text-neutral-400 transition hover:text-neutral-900 admin-dark:hover:text-white">{item.label}</Link>}
              {!isLast && <span className="text-neutral-400">›</span>}
            </span>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        {canEditSite(user?.role) && <FiscalYearPicker />}
        <Link
          to={adminPath('/meldingen')}
          title={t('nav.notifications')}
          aria-label={unreadNotifications ? t('notifications.unreadCount', { count: unreadNotifications }) : t('nav.notifications')}
          className={`${barButtonClass} relative w-10.5`}
        >
          <Bell className="size-4" />
          {unreadNotifications > 0 && (
            <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-(--admin-complement) px-1 text-center text-[10px] font-bold leading-4 text-(color:--admin-on-complement) text-shadow-xs text-shadow-black/30">
              {unreadNotifications}
            </span>
          )}
        </Link>

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-haspopup="true"
            aria-label={fullName}
            // Small screens: just the profile picture
            className="flex cursor-pointer items-center gap-3 rounded-full transition md:border md:border-neutral-200 md:admin-dark:border-neutral-700 md:bg-neutral-50 md:admin-dark:bg-neutral-900 md:py-0.5 md:pr-1.5 md:pl-3 md:hover:bg-neutral-100 md:admin-dark:hover:bg-white/10"
          >
            <ChevronDown className={`hidden size-4 text-neutral-500 admin-dark:text-neutral-400 transition md:block ${menuOpen ? 'rotate-180' : ''}`} />
            <span className="hidden flex-col text-right leading-tight md:flex">
              <span className="text-sm font-semibold">{fullName}</span>
              <span className="text-xs text-neutral-500 admin-dark:text-neutral-400">{roleLabel}</span>
            </span>
            <UserAvatar user={user} className="size-8 text-xs" />
          </button>

          {menuOpen && (
            <div className="admin-menu-in absolute right-0 z-40 mt-2 w-72 origin-top-right overflow-hidden rounded-card border border-neutral-200 admin-dark:border-neutral-700 bg-white admin-dark:bg-neutral-800 shadow-xl shadow-black/10">
              {/* Who's signed in */}
              <div className="flex items-center gap-3 border-b border-neutral-100 admin-dark:border-neutral-700 bg-neutral-50 admin-dark:bg-neutral-900 px-4 py-3.5">
                <UserAvatar user={user} className="size-11 text-sm" />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{fullName}</span>
                  <span className="block truncate text-sm text-neutral-500 admin-dark:text-neutral-400" title={user?.email}>{user?.email}</span>
                  {user?.role && (
                    <span className="mt-1 inline-block rounded-full bg-gold-gradient px-2 py-0.5 text-[11px] font-semibold text-(color:--admin-on-accent)">
                      {roleLabel}
                    </span>
                  )}
                </span>
              </div>

              <div className="p-1.5">
                <Link
                  to={adminPath('/account')}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 rounded-item px-3 py-2 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
                >
                  <UserRound className="size-4 text-neutral-500 admin-dark:text-neutral-400" />
                  {t('nav.account')}
                </Link>
                {isAdministrator(user?.role) && (
                  <Link
                    to={adminPath('/instellingen')}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 rounded-item px-3 py-2 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
                  >
                    <Settings className="size-4 text-neutral-500 admin-dark:text-neutral-400" />
                    {t('nav.settings')}
                  </Link>
                )}

                <button
                  type="button"
                  role="switch"
                  aria-checked={dark}
                  onClick={toggleDark}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-item px-3 py-2 text-sm font-medium transition hover:bg-neutral-100 admin-dark:hover:bg-white/10"
                >
                  <span className="flex items-center gap-3">
                    <Moon className="size-4 text-neutral-500 admin-dark:text-neutral-400" />
                    {t('nav.darkMode')}
                  </span>
                  <span className={`relative h-5 w-9 shrink-0 rounded-full transition ${dark ? 'bg-gold-gradient' : 'bg-neutral-300 admin-dark:bg-neutral-600'}`}>
                    <span className={`absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm transition ${dark ? 'translate-x-4' : ''}`} />
                  </span>
                </button>

                <div className="flex items-center justify-between gap-3 rounded-item px-3 py-1.5 text-sm font-medium">
                  <span className="flex items-center gap-3">
                    <Languages className="size-4 text-neutral-500 admin-dark:text-neutral-400" />
                    {t('language')}
                  </span>
                  <AdminLanguageSwitch />
                </div>
              </div>

              <div className="border-t border-neutral-100 admin-dark:border-neutral-700 p-1.5">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-item px-3 py-2 text-sm font-medium text-[#d4475e] transition hover:bg-[#d4475e]/10"
                >
                  <LogOut className="size-4" />
                  {t('common.logout')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
