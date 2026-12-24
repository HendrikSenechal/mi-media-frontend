import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate, useParams } from 'react-router-dom';
import useSWR from 'swr';
import { Bell, Briefcase, Building2, CalendarCheck, CalendarHeart, ChevronDown, ClipboardCheck, Images, LayoutDashboard, ListChecks, GlassWater, LogOut, Megaphone, PanelLeftClose, Quote, Radar, PanelLeftOpen, Settings, UserRound, UsersRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useAuth } from '../contexts/auth.js';
import { useConfirmLeave } from '../contexts/unsaved.js';
import { useAdminPath } from '../paths.js';
import { canAssign, canEditSite, canManageUsers, isAdministrator, isTeam } from '../roles.js';
import { useNotifications } from '../notifications.js';
import SnapLogo from './snap-logo.jsx';

// Add new admin pages here (labels live in the admin locales under "nav"),
// in their group (a heading, or a line when the menu is collapsed; a group
// without visible links doesn't show).
// `menu`: a menu instead of a link of its own: 'pages' the website pages,
// 'commissions' and 'social' their list and calendar, 'followUp' its pages,
// 'users' the accounts and their ranking.
// `allow`: only shown to the roles it lets in (admin/roles.js).
// `badge`: shows a count: 'commissions' the ones still a request, 'jobs' your
// jobs waiting for your answer, 'followUp' the fees to pay, late
// deliveries and double bookings, 'notifications' the unread notifications.
const groups = [
  {
    key: 'start',
    links: [
      { to: '/dashboard', labelKey: 'nav.dashboard', Icon: LayoutDashboard },
      { to: '/opdrachten', labelKey: 'nav.myJobs', Icon: CalendarCheck, menu: 'myJobs', allow: isTeam, badge: 'jobs' },
      { to: '/meldingen', labelKey: 'nav.notifications', Icon: Bell, badge: 'notifications' },
    ],
  },
  {
    key: 'work',
    links: [
      { to: '/commissies', labelKey: 'nav.commissions', Icon: Briefcase, menu: 'commissions', allow: canEditSite, badge: 'commissions' },
      { to: '/opvolging', labelKey: 'nav.followUp', Icon: ClipboardCheck, menu: 'followUp', allow: canEditSite, badge: 'followUp' },
      { to: '/klanten', labelKey: 'nav.clients', Icon: Building2, allow: canEditSite },
    ],
  },
  {
    key: 'website',
    links: [
      { to: '/paginas', labelKey: 'nav.pages', Icon: Images, menu: 'pages', allow: canEditSite },
    ],
  },
  {
    key: 'marketing',
    links: [
      { to: '/sociale-media', labelKey: 'nav.social', Icon: Megaphone, menu: 'social', allow: canEditSite },
      { to: '/context', labelKey: 'nav.context', Icon: Radar, allow: canEditSite },
      { to: '/referenties', labelKey: 'nav.references', Icon: Quote, allow: canEditSite },
    ],
  },
  {
    key: 'extras',
    links: [
      { to: '/lijst', labelKey: 'nav.list', Icon: ListChecks, allow: canEditSite },
      { to: '/baco', labelKey: 'nav.baco', Icon: GlassWater },
    ],
  },
  {
    key: 'manage',
    links: [
      { to: '/gebruikers', labelKey: 'nav.users', Icon: UsersRound, menu: 'users', allow: canManageUsers },
      { to: '/feestdagen', labelKey: 'holidays.title', Icon: CalendarHeart, allow: canManageUsers },
      { to: '/instellingen', labelKey: 'nav.settings', Icon: Settings, allow: isAdministrator },
      { to: '/account', labelKey: 'nav.account', Icon: UserRound },
    ],
  },
];

const STORAGE_KEY = 'adminSidebarCollapsed';

function readCollapsed() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

// `current`: one of its pages is shown (white text, the page itself gets
// the gradient)
// Every item (and its hover): well rounded top left and bottom right, slightly on the other corners
const itemClass = (active, collapsed, current = false) => `flex w-full cursor-pointer items-center gap-3 rounded-item py-2 text-sm font-medium transition-colors ${
  collapsed ? 'justify-center px-0' : 'px-3'
} ${
  active
    ? 'bg-gold-gradient text-(color:--admin-on-accent)'
    : `${current ? 'text-white' : 'text-white/75'} hover:bg-white/10 hover:text-white`
}`;

/**
 * A menu instead of a link (no page of its own): `items` are its links,
 * { to, label, active, count }. Open by itself while one of them is shown. With
 * the sidebar collapsed, the menu opens as a panel next to the icon.
 */
function MenuNavItem({ to, labelKey, Icon, items, collapsed, onNavigate, badge }) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { pathname } = useLocation();
  const onPages = pathname.startsWith(adminPath(to));
  const [open, setOpen] = useState(onPages);
  // Open, with counts on its links: those show instead of the total
  const count = open && !collapsed && items.some((item) => item.count > 0) ? 0 : (badge?.count ?? 0);
  // The collapsed panel, while it's open: where it goes on screen, next to
  // the icon and outside the scrolling links (which would cut it off)
  const [panelAt, setPanelAt] = useState(null);
  const panelOpen = collapsed && panelAt !== null;
  const panelRef = useRef(null);

  // Opens when one of its pages is shown (e.g. after a direct link)
  useEffect(() => {
    if (onPages) setOpen(true);
  }, [onPages]);

  // The collapsed panel closes on a click outside it or Escape
  useEffect(() => {
    if (!panelOpen) return undefined;
    const close = () => setPanelAt(null);
    const onClick = (e) => {
      if (!panelRef.current?.contains(e.target)) close();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    // Scrolling the links moves the icon away from it
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', close, true);
    };
  }, [panelOpen]);

  const choose = () => {
    setPanelAt(null);
    onNavigate?.();
  };

  const toggle = (e) => {
    if (!collapsed) {
      setOpen((v) => !v);
      return;
    }
    const box = e.currentTarget.getBoundingClientRect();
    setPanelAt(panelOpen ? null : { top: box.top, left: box.right + 8 });
  };

  const pageLinks = items.map((item) => (
    <li key={item.to}>
      <NavLink
        to={adminPath(item.to)}
        onClick={choose}
        aria-current={item.active ? 'page' : undefined}
        className={`flex items-center gap-2 rounded-item px-3 py-1.5 text-sm transition-colors ${
          item.active ? 'bg-gold-gradient font-medium text-(color:--admin-on-accent)' : 'text-white/70 hover:bg-white/10 hover:text-white'
        }`}
      >
        <span className="truncate">{item.label}</span>
        {item.count > 0 && <span className="ml-auto rounded-full bg-(--admin-complement) px-1.5 text-[11px] font-bold leading-5 text-(color:--admin-on-complement) text-shadow-xs text-shadow-black/30">{item.count}</span>}
      </NavLink>
    </li>
  ));

  return (
    <li ref={panelRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={collapsed ? panelOpen : open}
        title={collapsed ? t(labelKey) : undefined}
        aria-label={collapsed ? t(labelKey) : undefined}
        className={itemClass(false, collapsed, onPages)}
      >
        <span className="relative shrink-0">
          <Icon className="size-4" />
          {count > 0 && collapsed && <span className="absolute -right-1 -top-1 size-2 rounded-full bg-(--admin-complement)" />}
        </span>
        {!collapsed && (
          <>
            <span className="truncate">{t(labelKey)}</span>
            {count > 0 && (
              <span className="ml-auto rounded-full bg-(--admin-complement) px-1.5 text-[11px] font-bold leading-5 text-(color:--admin-on-complement) text-shadow-xs text-shadow-black/30" aria-label={badge.label}>
                {count}
              </span>
            )}
            <ChevronDown className={`${count > 0 ? '' : 'ml-auto'} size-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
          </>
        )}
      </button>

      {open && !collapsed && <ul className="mt-1 ml-5 flex flex-col gap-0.5 border-l border-white/10 pl-3">{pageLinks}</ul>}

      {panelOpen && (
        <div style={panelAt} className="admin-menu-in fixed z-40 w-52 rounded-item border border-white/10 bg-neutral-900 p-1.5 shadow-xl">
          <p className="px-3 pt-1 pb-2 text-xs font-semibold uppercase tracking-wider text-white/40">{t(labelKey)}</p>
          <ul className="flex flex-col gap-0.5">{pageLinks}</ul>
        </div>
      )}
    </li>
  );
}

/** "Pages": the website pages; choosing one opens its editor. */
function PagesNavItem(props) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { pathname } = useLocation();
  const { data: definitions } = useSWR('pages', api.getById);
  const items = (definitions ?? []).map((d) => ({
    to: `${props.to}/${d.page}`,
    label: t(`pages.pageNames.${d.page}`, { defaultValue: d.label }),
    active: pathname === adminPath(`${props.to}/${d.page}`),
  }));
  return <MenuNavItem {...props} items={items} />;
}

/** A list (with its items), its calendar and maybe a kanban board, under `labels` (list, calendar, board keys). */
function ListCalendarNavItem({ labels, ...props }) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { pathname } = useLocation();
  const calendar = `${props.to}/kalender`;
  const onCalendar = pathname.startsWith(adminPath(calendar));
  const board = `${props.to}/kanban`;
  const onBoard = Boolean(labels[2]) && pathname.startsWith(adminPath(board));
  const items = [
    { to: props.to, label: t(labels[0]), active: pathname.startsWith(adminPath(props.to)) && !onCalendar && !onBoard },
    { to: calendar, label: t(labels[1]), active: onCalendar },
    ...(labels[2] ? [{ to: board, label: t(labels[2]), active: onBoard }] : []),
  ];
  return <MenuNavItem {...props} items={items} />;
}

/** "Commissions": the list (with each commission), the calendar and the kanban board. */
const CommissionsNavItem = (props) => <ListCalendarNavItem {...props} labels={['commissions.list', 'commissions.calendar', 'commissions.board.title']} />;

/** "Social media": the planned posts as a list and as a calendar. */
const SocialNavItem = (props) => <ListCalendarNavItem {...props} labels={['social.list', 'social.calendar']} />;

/** "My jobs": yours as a list and as a calendar. */
const MyJobsNavItem = (props) => <ListCalendarNavItem {...props} labels={['myJobs.list', 'myJobs.calendar']} />;

/** "Users": every account, and who is asked first for what. */
function UsersNavItem(props) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { pathname } = useLocation();
  const ranking = `${props.to}/rangorde`;
  const items = [
    { to: props.to, label: t('users.all'), active: pathname === adminPath(props.to) },
    { to: ranking, label: t('ranking.title'), active: pathname === adminPath(ranking) },
  ];
  return <MenuNavItem {...props} items={items} />;
}

/** "Follow-up": a page for each kind of thing that needs attention. */
function FollowUpNavItem(props) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { counts } = props.badge;
  const items = [
    // What people are paid: administrators and managers
    canAssign(user?.role) && { page: 'vergoedingen', label: t('nav.fees'), count: counts.fees },
    { page: 'dubbele-boekingen', label: t('doubleBookings.title'), count: counts.doubleBookings },
    { page: 'leveringen', label: t('deliveries.title'), count: counts.deliveries },
    { page: 'facturen', label: t('overdueInvoices.title') },
  ]
    .filter(Boolean)
    .map(({ page, ...item }) => ({ ...item, to: `${props.to}/${page}`, active: pathname === adminPath(`${props.to}/${page}`) }));
  return <MenuNavItem {...props} items={items} />;
}

const MENUS = { users: UsersNavItem, followUp: FollowUpNavItem, pages: PagesNavItem, commissions: CommissionsNavItem, social: SocialNavItem, myJobs: MyJobsNavItem };

/** The menu links; shared by the desktop sidebar and the mobile menu. */
export function NavItems({ collapsed = false, onNavigate }) {
  const { t } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { user } = useAuth();
  // Commissions that are still a request (those from the website start as
  // one), checked again every minute
  const { data: newCommissions } = useSWR(canEditSite(user?.role) ? 'commissions?status=new&page=1&limit=1' : null, api.getPage, { refreshInterval: 60_000 });
  const requests = newCommissions?.total ?? 0;
  const unreadNotifications = useNotifications().unread;
  // Your jobs waiting for your answer
  const { data: myJobs } = useSWR(isTeam(user?.role) ? 'my-assignments' : null, api.getAll, { refreshInterval: 60_000 });
  const waitingJobs = myJobs?.filter((job) => job.response === 'pending').length ?? 0;
  // What needs attention: fees to pay, late deliveries and double bookings
  const followsUp = canEditSite(user?.role);
  const { data: lateDeliveries } = useSWR(followsUp ? 'commissions/deliveries?within=0' : null, api.getAll, { refreshInterval: 60_000 });
  const { data: doubleBookings } = useSWR(followsUp ? 'commissions/double-bookings' : null, api.getAll, { refreshInterval: 60_000 });
  const { data: owed } = useSWR(canAssign(user?.role) ? 'commissions/fees' : null, api.getById, { refreshInterval: 60_000 });
  const followUps = {
    fees: owed?.items.flatMap((person) => person.jobs).filter((job) => job.due).length ?? 0,
    deliveries: lateDeliveries?.filter((item) => item.daysLeft < 0).length ?? 0,
    doubleBookings: doubleBookings?.length ?? 0,
  };
  const attention = followUps.fees + followUps.deliveries + followUps.doubleBookings;
  const badges = {
    jobs: { count: waitingJobs, label: t('myJobs.waitingCount', { count: waitingJobs }) },
    commissions: { count: requests, label: t('commissions.newCount', { count: requests }) },
    followUp: { count: attention, label: t('followUp.attentionCount', { count: attention }), counts: followUps },
    notifications: { count: unreadNotifications, label: t('notifications.unreadCount', { count: unreadNotifications }) },
  };

  const visible = groups
    .map((group) => ({ ...group, links: group.links.filter((link) => !link.allow || link.allow(user?.role)) }))
    .filter((group) => group.links.length);

  return (
    <ul className="flex flex-1 flex-col gap-1">
      {visible.map((group, index) => (
        <li key={group.key} className={index > 0 ? 'mt-3' : ''}>
          {index > 0 &&
            (collapsed ? (
              <div className="mx-3 mb-2 border-t border-white/10" aria-hidden="true" />
            ) : (
              <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/40">{t(`nav.groups.${group.key}`)}</p>
            ))}
          <ul className="flex flex-col gap-1">
            {group.links.map(({ to, labelKey, Icon, menu, badge }) => {
              const count = badge ? badges[badge].count : 0;
              const Menu = MENUS[menu];
              return Menu ? (
                <Menu key={to} to={to} labelKey={labelKey} Icon={Icon} collapsed={collapsed} onNavigate={onNavigate} badge={badge ? badges[badge] : undefined} />
              ) : (
                <li key={to}>
                  <NavLink
                    to={adminPath(to)}
                    onClick={onNavigate}
                    // With the labels hidden, the name shows as a tooltip instead
                    title={collapsed ? t(labelKey) : undefined}
                    aria-label={collapsed ? t(labelKey) : undefined}
                    className={({ isActive }) => itemClass(isActive, collapsed)}
                  >
                    <span className="relative shrink-0">
                      <Icon className="size-4" />
                      {count > 0 && collapsed && <span className="absolute -right-1 -top-1 size-2 rounded-full bg-(--admin-complement)" />}
                    </span>
                    {!collapsed && <span className="truncate">{t(labelKey)}</span>}
                    {count > 0 && !collapsed && (
                      <span className="ml-auto rounded-full bg-(--admin-complement) px-1.5 text-[11px] font-bold leading-5 text-(color:--admin-on-complement) text-shadow-xs text-shadow-black/30" aria-label={badges[badge].label}>
                        {count}
                      </span>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}

// Desktop sidebar; on small screens the mobile menu (mobile-nav.jsx) takes over
export default function Sidebar() {
  const { t } = useTranslation(ADMIN_NS);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const { logout } = useAuth();
  const confirmLeave = useConfirmLeave();
  const navigate = useNavigate();
  const { lang } = useParams();

  const toggle = () => {
    setCollapsed((current) => {
      try {
        localStorage.setItem(STORAGE_KEY, String(!current));
      } catch {
        // not remembered, but still toggled for this visit
      }
      return !current;
    });
  };

  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const toggleLabel = t(collapsed ? 'nav.expand' : 'nav.collapse');

  const handleLogout = async () => {
    if (!(await confirmLeave())) return;
    logout();
    navigate(`/${lang}/login`, { replace: true });
  };

  return (
    <nav
      className={`hidden shrink-0 flex-col rounded-br-4xl bg-neutral-950 text-white transition-[width] duration-300 ease-in-out md:flex ${
        collapsed ? 'w-16 p-2' : 'w-64 p-4'
      }`}
    >
      {/* The mark on the left, the word next to it; collapsed, only the mark */}
      <div className={`flex justify-center ${collapsed ? 'mb-6 pt-3' : 'mb-8 pt-4'}`}>
        <SnapLogo withWord={!collapsed} className="h-8 w-auto" />
      </div>

      {/* The links and log out scroll when they don't fit below the logo;
          log out stays at the bottom when they do. Out to the sidebar's
          right edge, so the scrollbar runs along it */}
      <div
        className={`-ml-1 flex min-h-0 flex-1 flex-col overflow-y-auto pl-1 [scrollbar-color:rgb(255_255_255/0.2)_transparent] [scrollbar-width:thin] ${
          collapsed ? '-mr-2 pr-2' : '-mr-4 pr-4'
        }`}
      >
        <NavItems collapsed={collapsed} />

        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? t('common.logout') : undefined}
          aria-label={collapsed ? t('common.logout') : undefined}
          // As far above the line as the collapse button is below it (the band's padding)
          className={`mt-4 flex w-full shrink-0 cursor-pointer items-center gap-3 rounded-item py-2 text-sm font-medium text-[#d4475e] transition-colors hover:bg-[#d4475e]/15 ${
            collapsed ? 'mb-2 justify-center px-0' : 'mb-3 px-3'
          }`}
        >
          <LogOut className="size-4 shrink-0" />
          {!collapsed && <span>{t('common.logout')}</span>}
        </button>
      </div>

      {/* A band of its own at the bottom, like a footer */}
      <div className={`mt-auto rounded-br-4xl border-t border-white/10 ${collapsed ? '-mx-2 -mb-2 p-2' : '-mx-4 -mb-4 p-3'}`}>
        <button
          type="button"
          onClick={toggle}
          title={toggleLabel}
          aria-label={toggleLabel}
          aria-expanded={!collapsed}
          className={`flex w-full cursor-pointer items-center gap-3 rounded-item py-2 text-sm text-white/60 transition-colors hover:bg-white/10 hover:text-white ${
            collapsed ? 'justify-center px-0' : 'px-3'
          }`}
        >
          <ToggleIcon className="size-4 shrink-0" />
          {!collapsed && <span>{toggleLabel}</span>}
        </button>
      </div>
    </nav>
  );
}
