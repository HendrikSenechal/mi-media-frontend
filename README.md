# Mirco Photo — website

Portfolio site for Mirco Photo (nightlife, event & corporate, and wedding photography). React 19 + Vite, styled with Tailwind CSS v4, in Dutch and English.

## Commands

```sh
pnpm install
pnpm dev       # local dev server
pnpm build     # production build into dist/
pnpm preview   # serve the production build locally
pnpm lint
```

## Structure

```text
src/
  main.jsx              router; every page is lazy-loaded
  components/
    layout.jsx          navbar, footer, scroll-reveal (data-aos) observer
    general/            shared UI: section, section-header, buttons, icons,
                        language switcher, social links, form pickers
    home/               landing page + footer client carousel
    portfolio/          portfolio page sections (hero, gallery, services, video, …)
    legal/              legal page layout
  pages/                one file per route
  api/                  static site data: contact details & socials (site.js),
                        client logos (clients.js), FAQ (faq.js)
  lib/                  helpers (asset URLs, Google Maps loader)
  i18n/                 i18next setup + locales/en.json, locales/nl.json
  assets/               images and video
public/
  send_email.php        contact-form mail handler, served from the site root
```

## Conventions

- **File names** are kebab-case (`corporate-services.jsx`); components inside are PascalCase (`CorporateServices`).
- **Imports** use explicit extensions (`./section.jsx`, `../api/site.js`).
- **Text** always goes through i18next: `t('portfolio.work.eyebrow', 'The work')`. Add every new key to both `en.json` and `nl.json`.
- **Icons** come from `lucide-react`; brand logos (Instagram, Facebook, WhatsApp) from `components/general/brand-icons.jsx`.
- **Brand colours** are the `gold-*` tokens and the `gold-text` / `gold-bg` gradients in `index.css`. Despite the name they're the blue-violet brand palette.
- **Images** are imported (`import img from '../assets/…'`) so Vite bundles them. Files whose path is computed at runtime (numbered gallery photos, video folders) go through `assetUrl()` in `lib/assets.js`. Don't use plain `'/src/assets/…'` strings: they work in dev but are missing from the production build.
- **Photos** are web-sized: max 2400 px on the long side, JPEG quality ~92.

## SEO

- **Per page**: `src/seo/pages.js` lists every indexable route. Its title, description and breadcrumb name live in the locale files under `seo.<page>`. `src/seo/head.js` turns that into the `<title>`, meta description, canonical, `hreflang` (nl / en / x-default), Open Graph / Twitter tags and JSON-LD (business, website, breadcrumbs, services, FAQ).
- **At runtime** the `<Seo page="…" />` component renders those tags (React 19 moves them into `<head>`).
- **At build time** `scripts/prerender.mjs` (part of `pnpm build`) writes `dist/<lang>/<path>/index.html` for every page with the same tags already in the HTML, plus `dist/sitemap.xml`. This is for crawlers and link previews that don't run JavaScript.
- **Adding a page**: add it to `pages.js`, add `seo.<key>.title/description/name` to both locale files, render `<Seo page="<key>" />` in the page, and give the page exactly one `<h1>`.
- **Static files**: `public/robots.txt`, `public/og/*.jpg` (1200×630 share images), `public/logo.png` (logo used in structured data).
- **Hosting**: `public/.htaccess` (Apache) redirects `/` to `/nl`, serves `/<lang>/<path>` from the prerendered folder, falls back to the SPA, and sets caching. On another host, recreate those rules.
- The site URL (`https://www.mircophoto.com`) is set in `src/seo/site-info.js`.

## Portfolio images

Each portfolio has a folder `src/assets/prtf-<name>/` (`event`, `night`, `wedding`):

- `prtf-<name>-1.jpg` … `prtf-<name>-40.jpg`: the two gallery batches (1–20, 21–40)
- `video/`: showcase clips and their poster/cover images
- other subfolders: photos for that page's sections (services, process, …)
