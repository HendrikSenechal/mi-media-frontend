import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// Libraries every page needs go into one long-cached "vendor" chunk, so a
// content update doesn't make visitors re-download React etc. Keep this a
// single chunk: splitting these into several vendor chunks lets Rollup
// create cycles between them (react-i18next then runs before React is
// initialised and the app fails to start). Page-specific libraries (the
// contact form's phone/date pickers) stay in their own lazy chunks.
const VENDOR = ['react', 'react-dom', 'scheduler', 'react-router', 'react-router-dom', 'i18next', 'react-i18next', 'simplebar-react', 'simplebar-core'];

const DAY = 24 * 60 * 60;

// The webapp (app.mircophoto.com) installs as an app and stays readable
// offline. Its service worker is only registered there (src/admin/pwa.js),
// so the public website on www keeps behaving like a normal site. The
// manifest is linked at runtime for the same reason (public/manifest.webmanifest).
function webappPwa(apiUrl) {
  const apiOrigin = apiUrl ? new URL(apiUrl).origin : null;
  return VitePWA({
    injectRegister: false,
    registerType: 'prompt',
    // Provides virtual:pwa-register in development too (src/admin/pwa.js
    // imports it); nothing registers there, as dev isn't the webapp's address
    devOptions: { enabled: true },
    manifest: false,
    workbox: {
      // The app shell: every page opens offline from index.html
      globPatterns: ['index.html', 'assets/**/*.{js,css,svg,woff2}', 'pwa/*.png', 'manifest.webmanifest'],
      navigateFallback: '/index.html',
      navigateFallbackDenylist: [/\.php$/, /^\/sitemap\.xml$/, /^\/robots\.txt$/],
      cleanupOutdatedCaches: true,
      // Shows push notifications and opens their screen on a click
      importScripts: ['/push-sw.js'],
      // The rules are copied into the service worker as text: no variables
      // from this file inside them, only literal values (the API's address
      // goes in as a regular expression)
      runtimeCaching: [
        // Map tiles of the locations opened before (before the images rule, which would take them)
        {
          urlPattern: ({ url }) => url.hostname === 'tile.openstreetmap.org',
          handler: 'CacheFirst',
          options: {
            cacheName: 'webapp-map-tiles',
            expiration: { maxEntries: 1000, maxAgeSeconds: 30 * DAY },
            cacheableResponse: { statuses: [0, 200] },
          },
        },
        // Photos and logos, also the ones the API serves
        {
          urlPattern: ({ request }) => request.destination === 'image',
          handler: 'CacheFirst',
          options: {
            cacheName: 'webapp-images',
            expiration: { maxEntries: 300, maxAgeSeconds: 30 * DAY },
            cacheableResponse: { statuses: [0, 200] },
          },
        },
        // Data from the API: fresh when online, the last answer when offline.
        // Emptied on signing in and out (clearToken in contexts/auth.js).
        ...(apiOrigin
          ? [
            {
              urlPattern: new RegExp(`^${apiOrigin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/`),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'webapp-api',
                networkTimeoutSeconds: 5,
                expiration: { maxEntries: 500, maxAgeSeconds: 30 * DAY },
                cacheableResponse: { statuses: [200] },
              },
            },
          ]
          : []),
        {
          urlPattern: ({ url }) => url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com',
          handler: 'StaleWhileRevalidate',
          options: {
            cacheName: 'webapp-fonts',
            expiration: { maxEntries: 30, maxAgeSeconds: 365 * DAY },
            cacheableResponse: { statuses: [0, 200] },
          },
        },
      ],
    },
  });
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), webappPwa(loadEnv(mode, import.meta.dirname, 'VITE_').VITE_API_URL)],
  build: {
    // Read by scripts/prerender.mjs to preload each page's (hashed) hero image.
    manifest: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const pkg = id.split(/[\\/]node_modules[\\/]/).pop()?.split(/[\\/]/)[0];
          return id.includes('node_modules') && VENDOR.includes(pkg) ? 'vendor' : undefined;
        },
      },
    },
  },
}));
