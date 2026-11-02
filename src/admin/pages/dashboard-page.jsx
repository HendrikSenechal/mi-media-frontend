import useSWR from 'swr';
import { Link } from 'react-router-dom';
import { Building2, CalendarDays, ChartColumn, ChevronRight, HandCoins, MapPin, Receipt, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as api from '../api/index.js';
import { useAuth } from '../contexts/auth.js';
import { ADMIN_NS } from '../i18n/index.js';
import { useAdminPath } from '../paths.js';
import { canEditSite, isAdministrator } from '../roles.js';
import { ASSIGNMENT_TYPE_ICONS, formatMoney, formatPeriod, statusClass } from '../commissions.js';
import ApiStatusCard from '../components/api-status-card.jsx';

// Payments and costs aren't tracked yet: these shares of the revenue stand in
// for them, marked as an example on the dashboard
const EXAMPLE_TO_RECEIVE = 0.3;
const EXAMPLE_COSTS = 0.35;
const UPCOMING_SHOWN = 5;

function Figure({ label, value, hint, Icon, example }) {
  const { t } = useTranslation(ADMIN_NS);
  return (
    <div className="flex flex-col gap-3 rounded-card bg-white admin-dark:bg-neutral-800 p-5 shadow-sm" title={example ? t('dashboard.figures.exampleHint') : undefined}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-neutral-500 admin-dark:text-neutral-400">{label}</span>
        <span className="flex size-9 items-center justify-center rounded-item bg-neutral-100 admin-dark:bg-white/10">
          <Icon className="size-4 text-neutral-600 admin-dark:text-neutral-300" />
        </span>
      </div>
      <div>
        <p className="text-2xl font-bold tabular-nums">{value}</p>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500 admin-dark:text-neutral-400">
          {example && (
            <span className="rounded-full border border-dashed border-neutral-300 admin-dark:border-neutral-600 px-2 py-0.5 font-semibold">
              {t('dashboard.figures.example')}
            </span>
          )}
          {hint}
        </p>
      </div>
    </div>
  );
}

/** This year's revenue, with what's still to receive, the costs and the profit. */
function Figures({ figures }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const money = (amount) => (figures ? formatMoney(amount, i18n.language) : '—');
  const revenue = figures?.revenue ?? 0;
  const costs = Math.round(revenue * EXAMPLE_COSTS);
  const hint = figures ? t('dashboard.figures.thisYear', { year: figures.year }) : '';

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Figure label={t('dashboard.figures.profit')} value={money(revenue - costs)} Icon={TrendingUp} example />
      <Figure label={t('dashboard.figures.revenue')} value={money(revenue)} hint={hint} Icon={ChartColumn} />
      <Figure label={t('dashboard.figures.toReceive')} value={money(Math.round(revenue * EXAMPLE_TO_RECEIVE))} Icon={HandCoins} example />
      <Figure label={t('dashboard.figures.costs')} value={money(costs)} Icon={Receipt} example />
    </div>
  );
}

/** The coming commissions the signed-in user works on, the next one first. */
function Upcoming({ items }) {
  const { t, i18n } = useTranslation(ADMIN_NS);
  const adminPath = useAdminPath();
  const { user } = useAuth();
  // Only those who may open commissions get a link to them
  const linked = canEditSite(user?.role);
  const shown = (items ?? []).slice(0, UPCOMING_SHOWN);

  return (
    <section className="flex flex-col gap-4 rounded-card bg-white admin-dark:bg-neutral-800 p-6 shadow-sm">
      <div>
        <h2 className="text-lg font-bold">{t('dashboard.upcoming.title')}</h2>
        <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('dashboard.upcoming.subtitle')}</p>
      </div>

      {items && !items.length && <p className="text-sm text-neutral-500 admin-dark:text-neutral-400">{t('dashboard.upcoming.empty')}</p>}

      {shown.length > 0 && (
        <ul className="-mx-3 flex flex-col gap-1">
          {shown.map((item) => {
            // What you do in it (photo, video or clips) in the circle; the first kind when several
            const TypeIcon = ASSIGNMENT_TYPE_ICONS[item.types[0]] ?? CalendarDays;
            const row = (
              <>
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 admin-dark:bg-white/10"
                  title={item.types.map((type) => t(`commissions.assignmentTypes.${type}`)).join(', ')}
                >
                  <TypeIcon className="size-4 text-neutral-600 admin-dark:text-neutral-300" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="truncate font-semibold">{item.title}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusClass(item.status)}`}>{t(`commissions.statuses.${item.status}`)}</span>
                  </span>
                  {/* When, then where, then for whom */}
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-600 admin-dark:text-neutral-300">
                    <span className="flex items-center gap-1">
                      <CalendarDays className="size-3.5" />
                      {formatPeriod({ startAt: item.nextStart, endAt: item.nextEnd }, i18n.language)}
                    </span>
                    {item.city && (
                      <span className="flex items-center gap-1 text-neutral-500 admin-dark:text-neutral-400">
                        <MapPin className="size-3.5" />
                        {item.city}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-neutral-500 admin-dark:text-neutral-400">
                      <Building2 className="size-3.5" />
                      {item.client.name}
                    </span>
                  </span>
                </span>
              </>
            );
            return (
              <li key={item.id}>
                {linked ? (
                  <Link to={adminPath(`/commissies/${item.id}`)} className="flex items-center gap-3 rounded-item px-3 py-3 transition hover:bg-neutral-100 admin-dark:hover:bg-white/5">
                    {row}
                    <ChevronRight className="size-4 shrink-0 text-neutral-400" />
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 px-3 py-3">{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}

    </section>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { data } = useSWR('commissions/dashboard', api.getById);

  return (
    <div className="flex flex-col gap-6 p-6">
      <Figures figures={data?.figures} />

      {/* Side by side; the status card is for administrators only (it checks) */}
      <div className={`grid items-start gap-6 ${isAdministrator(user?.role) ? 'xl:grid-cols-2' : ''}`}>
        <Upcoming items={data?.upcoming} />
        <ApiStatusCard />
      </div>
    </div>
  );
}
