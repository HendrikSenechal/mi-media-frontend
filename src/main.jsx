import { StrictMode, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';

import SimpleBar from 'simplebar-react';
import 'simplebar-react/dist/simplebar.min.css';

import Layout from './components/layout.jsx';
import NotFound from './components/not-found.jsx';
import LanguageWrapper from './components/language-wrapper.jsx';
import LegacyAdminRedirect from './admin/legacy-redirect.jsx';

// Pages are split into their own chunks, so a visitor only downloads the
// code (and imported images) for the page they actually open.
// The webapp's role guard (admin/roles.js), loaded with the webapp code
const roleGuard = async (check) => {
  const [{ default: RequireRole }, roles] = await Promise.all([
    import('./admin/components/require-role.jsx'),
    import('./admin/roles.js'),
  ]);
  return <RequireRole allow={roles[check]} />;
};

const Home = lazy(() => import('./pages/home.jsx'));
const Event = lazy(() => import('./pages/portfolio/event.jsx'));
const Nightlife = lazy(() => import('./pages/portfolio/nightlife.jsx'));
const Wedding = lazy(() => import('./pages/portfolio/wedding.jsx'));
const About = lazy(() => import('./pages/about.jsx'));
const Contact = lazy(() => import('./pages/contact.jsx'));
const RequestForm = lazy(() => import('./pages/request-form.jsx'));
const PrivacyPolicy = lazy(() => import('./pages/legal/privacy-policy.jsx'));
const Disclaimer = lazy(() => import('./pages/legal/disclaimer.jsx'));
const CookiePolicy = lazy(() => import('./pages/legal/cookie-policy.jsx'));

// Only AOS's CSS is used; the reveal itself is driven by layout.jsx.
import 'aos/dist/aos.css';

import './index.css';
import './i18n/index.js';

const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/nl" replace />,
  },
  // Admin: reached via /nl/login or /en/login (linked from the footer
  // sitemap). Same /:lang prefix as the site; these named paths
  // outrank the site's /:lang/* catch-all. Loaded lazily, so visitors never
  // download this code.
  {
    path: '/:lang',
    lazy: async () => ({ Component: (await import('./admin/admin-root.jsx')).default }),
    children: [
      {
        path: 'login',
        lazy: async () => ({ Component: (await import('./admin/pages/login-page.jsx')).default }),
      },
      {
        lazy: async () => ({ Component: (await import('./admin/components/private-route.jsx')).default }),
        children: [
          {
            lazy: async () => ({ Component: (await import('./admin/admin-layout.jsx')).default }),
            children: [
              {
                path: 'dashboard',
                lazy: async () => ({ Component: (await import('./admin/pages/dashboard-page.jsx')).default }),
              },
              {
                // Your own jobs: the team, not clients
                lazy: async () => ({ element: await roleGuard('isTeam') }),
                children: [
                  {
                    path: 'opdrachten',
                    lazy: async () => ({ Component: (await import('./admin/pages/my-jobs-page.jsx')).default }),
                  },
                  {
                    path: 'opdrachten/kalender',
                    lazy: async () => ({ Component: (await import('./admin/pages/my-jobs-calendar-page.jsx')).default }),
                  },
                  {
                    path: 'opdrachten/:id',
                    lazy: async () => ({ Component: (await import('./admin/pages/my-job-page.jsx')).default }),
                  },
                ],
              },
              {
                // For every account
                path: 'baco',
                lazy: async () => ({ Component: (await import('./admin/pages/baco-page.jsx')).default }),
              },
              {
                // Not for employees and clients (admin/roles.js)
                lazy: async () => ({ element: await roleGuard('canEditSite') }),
                children: [
                  {
                    path: 'paginas/:page?',
                    lazy: async () => ({ Component: (await import('./admin/pages/pages-page.jsx')).default }),
                  },
                  {
                    path: 'lijst',
                    lazy: async () => ({ Component: (await import('./admin/pages/list-page.jsx')).default }),
                  },
                  {
                    path: 'aanvragen',
                    lazy: async () => ({ Component: (await import('./admin/pages/requests-page.jsx')).default }),
                  },
                  {
                    path: 'aanvragen/:id',
                    lazy: async () => ({ Component: (await import('./admin/pages/request-page.jsx')).default }),
                  },
                  {
                    path: 'commissies',
                    lazy: async () => ({ Component: (await import('./admin/pages/commissions-page.jsx')).default }),
                  },
                  {
                    path: 'sociale-media',
                    lazy: async () => ({ Component: (await import('./admin/pages/social-page.jsx')).default }),
                  },
                  {
                    path: 'referenties',
                    lazy: async () => ({ Component: (await import('./admin/pages/references-page.jsx')).default }),
                  },
                  {
                    path: 'context',
                    lazy: async () => ({ Component: (await import('./admin/pages/context-page.jsx')).default }),
                  },
                  {
                    path: 'sociale-media/kalender',
                    lazy: async () => ({ Component: (await import('./admin/pages/social-calendar-page.jsx')).default }),
                  },
                  {
                    path: 'commissies/kalender',
                    lazy: async () => ({ Component: (await import('./admin/pages/commission-calendar-page.jsx')).default }),
                  },
                  {
                    path: 'commissies/kanban',
                    lazy: async () => ({ Component: (await import('./admin/pages/commission-board-page.jsx')).default }),
                  },
                  {
                    path: 'commissies/nieuw',
                    lazy: async () => ({ Component: (await import('./admin/pages/commission-edit-page.jsx')).default }),
                  },
                  {
                    path: 'commissies/:id',
                    lazy: async () => ({ Component: (await import('./admin/pages/commission-page.jsx')).default }),
                  },
                  {
                    path: 'commissies/:id/bewerken',
                    lazy: async () => ({ Component: (await import('./admin/pages/commission-edit-page.jsx')).default }),
                  },
                  {
                    path: 'commissies/:id/opdrachten/nieuw',
                    lazy: async () => ({ Component: (await import('./admin/pages/assignment-edit-page.jsx')).default }),
                  },
                  {
                    path: 'commissies/:id/opdrachten/:assignmentId/bewerken',
                    lazy: async () => ({ Component: (await import('./admin/pages/assignment-edit-page.jsx')).default }),
                  },
                  {
                    // A menu of pages, no page of its own
                    path: 'opvolging',
                    element: <Navigate to="leveringen" replace />,
                  },
                  {
                    path: 'opvolging/dubbele-boekingen',
                    lazy: async () => ({ Component: (await import('./admin/pages/double-bookings-page.jsx')).default }),
                  },
                  {
                    path: 'opvolging/leveringen',
                    lazy: async () => ({ Component: (await import('./admin/pages/deliveries-page.jsx')).default }),
                  },
                  {
                    path: 'opvolging/facturen',
                    lazy: async () => ({ Component: (await import('./admin/pages/overdue-invoices-page.jsx')).default }),
                  },
                  {
                    path: 'klanten',
                    lazy: async () => ({ Component: (await import('./admin/pages/clients-page.jsx')).default }),
                  },
                  {
                    path: 'klanten/nieuw',
                    lazy: async () => ({ Component: (await import('./admin/pages/client-edit-page.jsx')).default }),
                  },
                  {
                    path: 'klanten/:id',
                    lazy: async () => ({ Component: (await import('./admin/pages/client-page.jsx')).default }),
                  },
                  {
                    path: 'klanten/:id/bewerken',
                    lazy: async () => ({ Component: (await import('./admin/pages/client-edit-page.jsx')).default }),
                  },
                ],
              },
              {
                // Fees: administrators and managers
                lazy: async () => ({ element: await roleGuard('canAssign') }),
                children: [
                  {
                    // Where it was before
                    path: 'vergoedingen',
                    element: <Navigate to="../opvolging/vergoedingen" replace />,
                  },
                  {
                    path: 'opvolging/vergoedingen',
                    lazy: async () => ({ Component: (await import('./admin/pages/fees-page.jsx')).default }),
                  },
                ],
              },
              {
                lazy: async () => ({ element: await roleGuard('canManageUsers') }),
                children: [
                  {
                    path: 'gebruikers',
                    lazy: async () => ({ Component: (await import('./admin/pages/users-page.jsx')).default }),
                  },
                ],
              },
              {
                lazy: async () => ({ element: await roleGuard('isAdministrator') }),
                children: [
                  {
                    path: 'instellingen',
                    lazy: async () => ({ Component: (await import('./admin/pages/settings-page.jsx')).default }),
                  },
                ],
              },
              {
                path: 'meldingen',
                lazy: async () => ({ Component: (await import('./admin/pages/notifications-page.jsx')).default }),
              },
              {
                path: 'account',
                lazy: async () => ({ Component: (await import('./admin/pages/account-page.jsx')).default }),
              },
            ],
          },
        ],
      },
    ],
  },
  // Old admin URLs without a language
  ...['/login', '/dashboard', '/paginas', '/lijst', '/aanvragen', '/klanten', '/commissies', '/gebruikers', '/instellingen', '/account', '/meldingen'].map((path) => ({ path, element: <LegacyAdminRedirect /> })),
  {
    path: '/:lang',
    element: <LanguageWrapper />,
    errorElement: <NotFound />,
    children: [
      // The request form on its own, without the site around it: a link
      // that's sent to people; with a client's token, filled in for them
      { path: 'aanvraag', element: <RequestForm /> },
      { path: 'aanvraag/:token', element: <RequestForm /> },
      {
        element: <Layout />,
        children: [
          { index: true, element: <Home /> },

          { path: 'foto/event', element: <Event /> },
          { path: 'foto/nightlife', element: <Nightlife /> },
          { path: 'foto/wedding', element: <Wedding /> },

          { path: 'about', element: <About /> },
          { path: 'contact', element: <Contact /> },

          { path: 'privacy-policy', element: <PrivacyPolicy /> },
          { path: 'disclaimer', element: <Disclaimer /> },
          { path: 'cookie-policy', element: <CookiePolicy /> },

          // Unknown URLs inside a language get the site's own 404 page
          // (with navbar and footer) instead of the router's default error.
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);

// Prerendered pages (scripts/prerender.mjs) ship static <head> tags for
// crawlers; the <Seo> component renders live ones, so drop the static copies
// to avoid duplicate titles/canonicals after client-side navigation.
document.querySelectorAll('[data-seo="static"]').forEach((el) => el.remove());

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SimpleBar style={{ maxHeight: '100vh' }}>
      <RouterProvider router={router} />
    </SimpleBar>
  </StrictMode>,
);